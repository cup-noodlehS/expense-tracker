import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { CreateTripSchema, ApiResponse } from '@/lib/types';
import { createTrip, findTripsByUserId, findAllTrips, findUserById } from '@/lib/db/models';
import { ObjectId } from 'mongodb';
import { TripMember } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Admins can see all trips, regular users only see their trips
    const trips = session.isAdmin
      ? await findAllTrips()
      : await findTripsByUserId(session.userId);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { trips },
    });
  } catch (error) {
    console.error('Get trips error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to fetch trips' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user is admin
    if (!session.isAdmin) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Only admins can create trips' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Validate input
    const validation = CreateTripSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: validation.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { name, description, memberIds } = validation.data;

    // Build members array with usernames
    const members: TripMember[] = [];
    for (const memberId of memberIds) {
      const user = await findUserById(memberId);
      if (user) {
        members.push({
          userId: new ObjectId(memberId),
          username: user.username,
          joinedAt: new Date(),
        });
      }
    }

    if (members.length === 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'No valid members found' },
        { status: 400 }
      );
    }

    // Create trip
    const trip = await createTrip(name, session.userId, members, description);

    return NextResponse.json<ApiResponse>(
      { success: true, data: { trip } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create trip error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to create trip' },
      { status: 500 }
    );
  }
}
