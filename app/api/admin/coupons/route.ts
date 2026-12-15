import { NextResponse } from 'next/server';
import { RepositoryTokens, ServiceTokens } from '@/src/backend/providers/container.provider';
import { CouponService } from '@/src/backend/services/coupon.service';
import { CouponRepository } from '@/src/backend/repositories/coupon.repository';
import { getAdminUserContext, handleServiceResult } from '@/src/backend/utils/route-helper.util';
import { createErrorResponse } from '@/src/backend/types/api-response.types';

/** Parses a value into a finite number; returns null for empty/absent/non-numeric values. */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  return Number.isFinite(n) ? n : null;
}

const isAbsent = (value: unknown): boolean =>
  value === null || value === undefined || value === '';

type CouponFieldError = { message: string; status: number };

/**
 * Server-side validation shared by POST and PUT.
 * Returns { message, status } — 409 for duplicate codes, 400 for bad input — or null when valid.
 */
async function validateCouponInput(
  couponRepo: CouponRepository,
  body: Record<string, any>,
  excludeId?: string
): Promise<CouponFieldError | null> {
  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
  if (!code) return { message: 'Coupon code is required', status: 400 };

  if (body.discount_type !== 'percentage' && body.discount_type !== 'fixed') {
    return { message: 'Discount type must be "percentage" or "fixed"', status: 400 };
  }

  const discountValue = toNumber(body.discount_value);
  if (discountValue === null) {
    return { message: 'Discount value is required and must be a number', status: 400 };
  }
  if (discountValue < 0) return { message: 'Discount value cannot be negative', status: 400 };
  if (body.discount_type === 'percentage' && discountValue > 100) {
    return { message: 'Percentage discount cannot exceed 100', status: 400 };
  }

  if (!isAbsent(body.min_order_amount)) {
    const value = toNumber(body.min_order_amount);
    if (value === null) return { message: 'Min order amount must be a number', status: 400 };
    if (value < 0) return { message: 'Min order amount cannot be negative', status: 400 };
  }

  if (!isAbsent(body.max_discount_amount)) {
    const value = toNumber(body.max_discount_amount);
    if (value === null) return { message: 'Max discount amount must be a number', status: 400 };
    if (value < 0) return { message: 'Max discount amount cannot be negative', status: 400 };
  }

  if (!isAbsent(body.usage_limit)) {
    const value = toNumber(body.usage_limit);
    if (value === null) return { message: 'Usage limit must be a number', status: 400 };
    if (value < 0) return { message: 'Usage limit cannot be negative', status: 400 };
  }

  let startsAt: Date | null = null;
  if (!isAbsent(body.starts_at)) {
    startsAt = new Date(String(body.starts_at));
    if (Number.isNaN(startsAt.getTime())) return { message: 'Start date is invalid', status: 400 };
  }
  let expiresAt: Date | null = null;
  if (!isAbsent(body.expires_at)) {
    expiresAt = new Date(String(body.expires_at));
    if (Number.isNaN(expiresAt.getTime())) return { message: 'Expiry date is invalid', status: 400 };
  }
  if (startsAt && expiresAt && expiresAt.getTime() < startsAt.getTime()) {
    return { message: 'Expiry date cannot be earlier than the start date', status: 400 };
  }

  // Duplicate code check (codes are normalized to upper case before comparing).
  const existing = await couponRepo.findByCode(code);
  if (!existing.success) {
    return { message: 'Internal server error', status: 500 };
  }
  if (existing.value && existing.value.id !== excludeId) {
    return { message: `Coupon code "${code}" already exists`, status: 409 };
  }

  return null;
}

/** Normalizes a validated coupon body: upper-case code, numbers coerced, empty optionals → null. */
function normalizeCouponPayload(body: Record<string, any>): any {
  return {
    ...body,
    code: String(body.code).trim().toUpperCase(),
    description:
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim()
        : null,
    discount_value: toNumber(body.discount_value),
    min_order_amount: toNumber(body.min_order_amount),
    max_discount_amount: toNumber(body.max_discount_amount),
    usage_limit: toNumber(body.usage_limit),
    starts_at: isAbsent(body.starts_at) ? null : String(body.starts_at),
    expires_at: isAbsent(body.expires_at) ? null : String(body.expires_at),
  };
}

function validationErrorResponse(error: CouponFieldError) {
  return NextResponse.json(
    createErrorResponse(error.status === 409 ? 'CONFLICT' : 'VALIDATION_ERROR', error.message),
    { status: error.status }
  );
}

function invalidBodyResponse() {
  return NextResponse.json(
    createErrorResponse('VALIDATION_ERROR', 'Invalid request body'),
    { status: 400 }
  );
}

export async function POST(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return invalidBodyResponse();
    }
    const body = raw as Record<string, any>;

    const couponService = adminRes.value.scope.resolve<CouponService>(ServiceTokens.CouponService);
    const couponRepo = adminRes.value.scope.resolve<CouponRepository>(RepositoryTokens.CouponRepository);

    const invalid = await validateCouponInput(couponRepo, body);
    if (invalid) return validationErrorResponse(invalid);

    const result = await couponService.createCoupon(normalizeCouponPayload(body));
    return handleServiceResult(result, 201);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.max(1, parseInt(searchParams.get('limit') || searchParams.get('pageSize') || '50', 10) || 50);

    const couponService = adminRes.value.scope.resolve<CouponService>(ServiceTokens.CouponService);

    // No ?code param → list coupons (admin table view, paginated).
    // With ?code param → look up a single coupon by code.
    if (!code) {
      const result = await couponService.listCoupons({ page, pageSize: limit });
      if (!result.success) {
        console.error('[API /api/admin/coupons GET] Failed to fetch coupons:', result.error);
        return handleServiceResult(result);
      }
      const totalPages = Math.max(1, Math.ceil(result.value.total / limit));
      return NextResponse.json({
        success: true,
        data: { ...result.value, page, totalPages },
        coupons: result.value.items, // backwards-compatible key
      });
    }

    const result = await couponService.getCouponByCode(code);
    return handleServiceResult(result);
  } catch (err: any) {
    console.error('[API /api/admin/coupons GET] Error:', err);
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const body = await request.json().catch(() => ({}));
    const { id, ...dto } = body;

    if (!id) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'Coupon id is required'),
        { status: 400 }
      );
    }

    const couponService = adminRes.value.scope.resolve<CouponService>(ServiceTokens.CouponService);
    const result = await couponService.updateCoupon(id, dto);

    return handleServiceResult(result);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}

/** Full validated update, used by the Edit modal (PATCH stays partial for status toggles). */
export async function PUT(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return invalidBodyResponse();
    }
    const body = raw as Record<string, any>;
    const { id } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'Coupon id is required for update'),
        { status: 400 }
      );
    }

    const couponService = adminRes.value.scope.resolve<CouponService>(ServiceTokens.CouponService);
    const couponRepo = adminRes.value.scope.resolve<CouponRepository>(RepositoryTokens.CouponRepository);

    // Duplicate-code check excludes the coupon being edited.
    const invalid = await validateCouponInput(couponRepo, body, id);
    if (invalid) return validationErrorResponse(invalid);

    const { id: _id, ...dto } = body;
    const result = await couponService.updateCoupon(id, normalizeCouponPayload(dto));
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
        createErrorResponse('VALIDATION_ERROR', 'Coupon id is required'),
        { status: 400 }
      );
    }

    const couponService = adminRes.value.scope.resolve<CouponService>(ServiceTokens.CouponService);
    const result = await couponService.deleteCoupon(id);
    return handleServiceResult(result);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}