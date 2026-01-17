import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { CreateSettlementSchema, ApiResponse } from '@/lib/types';
import {
  findSettlementsByTripId,
  createSettlement,
  isTripMember,
  findTripById,
} from '@/lib/db/models';
import { ObjectId } from 'mongodb';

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

    const settlements = await findSettlementsByTripId(id);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { settlements },
    });
  } catch (error) {
    console.error('Get settlements error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to fetch settlements' },
      { status: 500 }
    );
  }
}

export async function POST(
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

    const { id: tripId } = await params;

    // Admins can access any trip, regular users must be members
    if (!session.isAdmin) {
      const isMember = await isTripMember(tripId, session.userId);
      if (!isMember) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'You are not a member of this trip' },
          { status: 403 }
        );
      }
    }

    const body = await request.json();

    // Validate input
    const validation = CreateSettlementSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: validation.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { toUserId, amount, note, settledAt } = validation.data;

    // Get trip to verify members and get usernames
    const trip = await findTripById(tripId);
    if (!trip) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Trip not found' },
        { status: 404 }
      );
    }

    // Find from (current user) and to members
    const fromMember = trip.members.find((m) => m.userId.toString() === session.userId);
    const toMember = trip.members.find((m) => m.userId.toString() === toUserId);

    if (!fromMember || !toMember) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Invalid users for settlement' },
        { status: 400 }
      );
    }

    // Create settlement
    const settlement = await createSettlement(
      tripId,
      {
        userId: new ObjectId(session.userId),
        username: fromMember.username,
      },
      {
        userId: new ObjectId(toUserId),
        username: toMember.username,
      },
      amount,
      settledAt ? new Date(settledAt) : undefined,
      note
    );

    return NextResponse.json<ApiResponse>(
      { success: true, data: { settlement } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create settlement error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to create settlement' },
      { status: 500 }
    );
  }
}
