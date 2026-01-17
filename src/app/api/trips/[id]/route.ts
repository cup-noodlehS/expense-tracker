import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ApiResponse } from '@/lib/types';
import { findTripById, isTripMember } from '@/lib/db/models';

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

    // Check if user is a member of the trip
    const isMember = await isTripMember(id, session.userId);
    if (!isMember) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'You are not a member of this trip' },
        { status: 403 }
      );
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
