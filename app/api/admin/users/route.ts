import { NextResponse } from 'next/server';
import { ServiceTokens, RepositoryTokens } from '@/src/backend/providers/container.provider';
import { UserService } from '@/src/backend/services/user.service';
import { ProfileRepository } from '@/src/backend/repositories/profile.repository';
import { getAdminUserContext, handleServiceResult } from '@/src/backend/utils/route-helper.util';
import { createErrorResponse } from '@/src/backend/types/api-response.types';
import { UpdateProfileDTO } from '@/src/backend/types/dto.types';

export async function GET(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || searchParams.get('id');

    if (userId) {
      const userService = adminRes.value.scope.resolve<UserService>(ServiceTokens.UserService);
      const result = await userService.getProfile(userId);
      return handleServiceResult(result);
    }

    // List all users for admin view (paginated — total comes from an exact count)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.max(1, parseInt(searchParams.get('limit') || searchParams.get('pageSize') || '50', 10) || 50);

    const profileRepo = adminRes.value.scope.resolve<ProfileRepository>(RepositoryTokens.ProfileRepository);
    const result = await profileRepo.findWithPagination(page, limit);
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

export async function PUT(request: Request) {
  try {
    const adminRes = await getAdminUserContext(request);
    if (!adminRes.success) {
      return handleServiceResult(adminRes);
    }

    const body = await request.json().catch(() => ({}));
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'userId is required for update'),
        { status: 400 }
      );
    }

    // Whitelist: only explicitly allowed fields may be updated.
    // Never pass the raw request body (or ...rest) into the update call.
    const updates: UpdateProfileDTO & { role?: string; updated_at?: string } = {};

    if (body.role !== undefined) {
      const allowedRoles = ["customer", "admin"]; // matches UserRole enum in the DB
      if (!allowedRoles.includes(body.role)) {
        return NextResponse.json(
          createErrorResponse('VALIDATION_ERROR', 'Invalid role value'),
          { status: 400 }
        );
      }
      updates.role = body.role;
    }

    if (body.full_name !== undefined) {
      updates.full_name = String(body.full_name).trim();
    }

    if (body.phone !== undefined) {
      updates.phone = String(body.phone).trim();
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        createErrorResponse('VALIDATION_ERROR', 'No valid fields provided for update'),
        { status: 400 }
      );
    }

    updates.updated_at = new Date().toISOString();

    const userService = adminRes.value.scope.resolve<UserService>(ServiceTokens.UserService);
    const result = await userService.updateProfile(userId, updates);

    return handleServiceResult(result);
  } catch (err: any) {
    return NextResponse.json(
      createErrorResponse('INTERNAL_SERVER_ERROR', 'Internal server error'),
      { status: 500 }
    );
  }
}
