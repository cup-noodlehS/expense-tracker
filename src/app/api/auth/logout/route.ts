import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ApiResponse } from '@/lib/types';

export async function POST() {
  try {
    const session = await getSession();
    session.destroy();

    return NextResponse.json<ApiResponse>({
      success: true,
    });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: 'An error occurred during logout',
      },
      { status: 500 }
    );
  }
}
