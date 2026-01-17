import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ApiResponse } from '@/lib/types';
import { searchUsers } from '@/lib/db/models';

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session.isLoggedIn || !session.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('search') || '';

    // If no query, return all users (for admins creating trips)
    const users = query ? await searchUsers(query) : await searchUsers('');

    // Map to simpler format without sensitive data
    const userList = users.map((user) => ({
      id: user._id.toString(),
      username: user.username,
    }));

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { users: userList },
    });
  } catch (error) {
    console.error('Search users error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to search users' },
      { status: 500 }
    );
  }
}
