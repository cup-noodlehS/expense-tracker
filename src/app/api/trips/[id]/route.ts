import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ApiResponse } from '@/lib/types';
import { findTripById, isTripMember, updateTrip, deleteTrip } from '@/lib/db/models';
import { z } from 'zod';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Admins can access any trip, regular users must be members
    if (!session.isAdmin) {
      const isMember = await isTripMember(id, session.userId);
      if (!isMember) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'You are not a member of this trip' },
          { status: 403 }
        );
      }
    }

    const trip = await findTripById(id);

    if (!trip) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Trip not found' },
        { status: 404 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { trip },
    });
  } catch (error) {
    console.error('Get trip error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to fetch trip' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Only admins can update trips
    if (!session.isAdmin) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Only admins can update trips' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    // Validate input
    const UpdateTripSchema = z.object({
      name: z.string().min(1).max(100).optional(),
      description: z.string().max(500).optional(),
    });

    const validation = UpdateTripSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: validation.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const success = await updateTrip(id, validation.data);

    if (!success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Trip not found or no changes made' },
        { status: 404 }
      );
    }

    const trip = await findTripById(id);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { trip },
    });
  } catch (error) {
    console.error('Update trip error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to update trip' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Only admins can delete trips
    if (!session.isAdmin) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Only admins can delete trips' },
        { status: 403 }
      );
    }

    const { id } = await params;

    const success = await deleteTrip(id);

    if (!success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Trip not found' },
        { status: 404 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { message: 'Trip deleted successfully' },
    });
  } catch (error) {
    console.error('Delete trip error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to delete trip' },
      { status: 500 }
    );
  }
}
