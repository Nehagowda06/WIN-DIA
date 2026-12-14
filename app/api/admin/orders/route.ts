import { NextResponse } from 'next/server';
import { ServiceTokens } from '@/src/backend/providers/container.provider';
import { OrderService } from '@/src/backend/services/order.service';
import { getAdminUserContext, handleServiceResult } from '@/src/backend/utils/route-helper.util';
import { createErrorResponse } from '@/src/backend/types/api-response.types';

export async function GET(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.max(1, parseInt(searchParams.get('limit') || searchParams.get('pageSize') || '50', 10) || 50);
    const status = searchParams.get('status') || undefined;
    const search = searchParams.get('search') || undefined;
    const all = searchParams.get('all') === 'true';

    const orderService = adminRes.value.scope.resolve<OrderService>(ServiceTokens.OrderService);

    // ?all=true → fetch EVERY matching order (used by the Excel export).
    // Pages through the API in chunks of 100 (the repo's max page size),
    // capped at 100 pages (10,000 rows) as a safety limit.
    if (all) {
      const chunkSize = 100;
      const first = await orderService.getUserOrders('', { page: 1, pageSize: chunkSize, status, search });
      if (!first.success) {
        return handleServiceResult(first);
      }
      let items = first.value.items;
      const total = first.value.total;
      const maxPages = Math.min(Math.ceil(total / chunkSize), 100);
      for (let p = 2; p <= maxPages; p++) {
        const chunk = await orderService.getUserOrders('', { page: p, pageSize: chunkSize, status, search });
        if (!chunk.success) break;
        items = items.concat(chunk.value.items);
      }
      return NextResponse.json({ success: true, data: { items, total, page: 1, totalPages: 1 } });
    }

    // Empty userId = list ALL orders (admin view). Status/search filters are
    // applied on the server BEFORE .range(), so they search the whole table.
    const result = await orderService.getUserOrders('', { page, pageSize: limit, status, search });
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

export async function PATCH(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const body = await request.json().catch(() => ({}));
    const { orderId, status, notes } = body;

    if (!orderId || !status) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'orderId and status are required'),
        { status: 400 }
      );
    }

    const orderService = adminRes.value.scope.resolve<OrderService>(ServiceTokens.OrderService);
    const result = await orderService.updateOrderStatus(orderId, status, notes, adminRes.value.id);

    return handleServiceResult(result);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}
