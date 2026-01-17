import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { CreateExpenseSchema, ApiResponse } from '@/lib/types';
import {
  findExpensesByTripId,
  createExpense,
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

    const expenses = await findExpensesByTripId(id);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { expenses },
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to fetch expenses' },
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
    const validation = CreateExpenseSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: validation.error.errors[0].message },
        { status: 400 }
      );
    }

    const { description, amount, currency, splitWithUserIds, date } = validation.data;

    // Get trip to verify members and get usernames
    const trip = await findTripById(tripId);
    if (!trip) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Trip not found' },
        { status: 404 }
      );
    }

    // Calculate equal share
    const sharePerPerson = amount / splitWithUserIds.length;

    // Build splitBetween array
    const splitBetween = splitWithUserIds.map((userId) => {
      const member = trip.members.find((m) => m.userId.toString() === userId);
      if (!member) {
        throw new Error(`User ${userId} is not a member of this trip`);
      }
      return {
        userId: new ObjectId(userId),
        username: member.username,
        share: sharePerPerson,
      };
    });

    // Find payer info
    const payer = trip.members.find((m) => m.userId.toString() === session.userId);
    if (!payer) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'You are not a member of this trip' },
        { status: 403 }
      );
    }

    // Create expense
    const expense = await createExpense(
      tripId,
      description,
      amount,
      {
        userId: new ObjectId(session.userId),
        username: payer.username,
      },
      splitBetween,
      currency || 'USD',
      date ? new Date(date) : undefined
    );

    return NextResponse.json<ApiResponse>(
      { success: true, data: { expense } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create expense error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to create expense' },
      { status: 500 }
    );
  }
}
