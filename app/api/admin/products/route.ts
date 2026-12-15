import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { ServiceTokens } from '@/src/backend/providers/container.provider';
import { ProductService } from '@/src/backend/services/product.service';
import { getAdminUserContext, handleServiceResult } from '@/src/backend/utils/route-helper.util';
import { createErrorResponse } from '@/src/backend/types/api-response.types';
import type { CreateProductDTO } from '@/src/backend/types/dto.types';

// Admin data must always be fresh and never cached by Next.js or a CDN.
export const dynamic = 'force-dynamic';

/** Busts the storefront's cached product fetch (see app/shop/page.tsx) so edits show up immediately. */
function revalidateStorefrontProducts() {
  revalidateTag('products', 'max');
  revalidatePath('/shop');
}

export async function GET(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.max(1, parseInt(searchParams.get('limit') || searchParams.get('pageSize') || '50', 10) || 50);

    const productService = adminRes.value.scope.resolve<ProductService>(ServiceTokens.ProductService);
    const result = await productService.listProducts({ page, pageSize: limit });
    if (!result.success) {
      return handleServiceResult(result);
    }
    const totalPages = Math.max(1, Math.ceil(result.value.total / limit));
    return NextResponse.json({ success: true, data: { ...result.value, page, totalPages } });
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}

/** Parses a value into a finite number; returns null for empty/absent/non-numeric values. */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  return Number.isFinite(n) ? n : null;
}

// The repo accepts the full column set (slug, price, etc.) even though CreateProductDTO
// only declares a subset — keep the required-name guarantee while allowing all columns.
type ProductValidation = { error: string } | { payload: CreateProductDTO & Record<string, any> };

/**
 * Server-side validation + normalization for product creation.
 * Required: name, slug, price (> 0), count_in_stock (>= 0).
 * Optional numerics (original_price, gi_value): empty → null, else non-negative numbers.
 */
function validateAndNormalizeProduct(body: Record<string, any>): ProductValidation {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) return { error: 'Product name is required' };

  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  if (!slug) return { error: 'Product slug is required' };

  const price = toNumber(body.price);
  if (price === null) return { error: 'Price is required and must be a number' };
  if (price <= 0) return { error: 'Price must be greater than 0' };

  const stock = toNumber(body.count_in_stock);
  if (stock === null) return { error: 'Stock quantity is required and must be a number' };
  if (stock < 0) return { error: 'Stock quantity cannot be negative' };

  let originalPrice: number | null = null;
  if (body.original_price !== '' && body.original_price !== null && body.original_price !== undefined) {
    originalPrice = toNumber(body.original_price);
    if (originalPrice === null) return { error: 'Original price must be a valid number' };
    if (originalPrice < 0) return { error: 'Original price cannot be negative' };
  }

  let giValue: number | null = null;
  if (body.gi_value !== '' && body.gi_value !== null && body.gi_value !== undefined) {
    giValue = toNumber(body.gi_value);
    if (giValue === null) return { error: 'GI value must be a valid number' };
    if (giValue < 0) return { error: 'GI value cannot be negative' };
  }

  // Strip the UI-only slug flag; it is never persisted.
  const { slugEdited: _slugEdited, ...rest } = body;

  const payload: CreateProductDTO & Record<string, any> = {
    ...rest,
    name,
    slug,
    price,
    count_in_stock: stock,
    original_price: originalPrice,
    gi_value: giValue,
    category_id: body.category_id || null,
  };

  return { payload };
}

export async function POST(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'Invalid request body'),
        { status: 400 }
      );
    }

    const validated = validateAndNormalizeProduct(raw as Record<string, any>);
    if ('error' in validated) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', validated.error),
        { status: 400 }
      );
    }

    const productService = adminRes.value.scope.resolve<ProductService>(ServiceTokens.ProductService);
    const result = await productService.createProduct(validated.payload);

    if (result.success) revalidateStorefrontProducts();
    return handleServiceResult(result, 201);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const body = await request.json().catch(() => ({}));
    const { id, ...dto } = body;

    if (!id) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'Product ID is required for update'),
        { status: 400 }
      );
    }

    const productService = adminRes.value.scope.resolve<ProductService>(ServiceTokens.ProductService);
    const result = await productService.updateProduct(id, dto);

    if (result.success) revalidateStorefrontProducts();
    return handleServiceResult(result);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'Product id query parameter is required'),
        { status: 400 }
      );
    }

    const productService = adminRes.value.scope.resolve<ProductService>(ServiceTokens.ProductService);
    const result = await productService.deleteProduct(id);

    if (result.success) revalidateStorefrontProducts();
    return handleServiceResult(result);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}
