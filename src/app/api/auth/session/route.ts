import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ApiResponse } from '@/lib/types';

export async function GET() {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.userId) {
      return NextResponse.json<ApiResponse>({
        success: true,
        data: { user: null },
      });
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        user: {
          id: session.userId,
          username: session.username,
          isAdmin: session.isAdmin,
        },
      },
    });
  } catch (error) {
    console.error('Session error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: 'An error occurred while fetching session',
      },
      { status: 500 }
    );
  }
}
