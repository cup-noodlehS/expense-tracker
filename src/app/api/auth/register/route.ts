import { NextRequest, NextResponse } from 'next/server';
import { RegisterSchema, ApiResponse } from '@/lib/types';
import { hashPassword } from '@/lib/auth/password';
import { getSession } from '@/lib/auth/session';
import { createUser, findUserByUsername } from '@/lib/db/models';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate input
    const validation = RegisterSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: validation.error.issues[0]?.message || 'Validation failed',
        },
        { status: 400 }
      );
    }

    const { username, password } = validation.data;

    // Check if user already exists
    const existingUser = await findUserByUsername(username);
    if (existingUser) {
      return NextResponse.json<ApiResponse>(
        {
          success: false,
          error: 'Username already exists',
        },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user (first user is admin)
    // You can modify this logic as needed
    const user = await createUser(username, passwordHash, false);

    // Create session
    const session = await getSession();
    session.userId = user._id.toString();
    session.username = user.username;
    session.isAdmin = user.isAdmin;
    session.isLoggedIn = true;
    await session.save();

    return NextResponse.json<ApiResponse>(
      {
        success: true,
        data: {
          userId: user._id.toString(),
          username: user.username,
          isAdmin: user.isAdmin,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json<ApiResponse>(
      {
        success: false,
        error: 'An error occurred during registration',
      },
      { status: 500 }
    );
  }
}
