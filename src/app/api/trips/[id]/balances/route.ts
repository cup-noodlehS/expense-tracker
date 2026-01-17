import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { ApiResponse } from '@/lib/types';
import {
  findExpensesByTripId,
  findSettlementsByTripId,
  isTripMember,
} from '@/lib/db/models';
import { calculateTripBalances, calculateDetailedBalances } from '@/lib/utils/balances';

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

    // Fetch expenses and settlements
    const expenses = await findExpensesByTripId(id);
    const settlements = await findSettlementsByTripId(id);

    // Calculate both aggregate and detailed balances
    const balances = calculateTripBalances(expenses, settlements);
    const detailedBalances = calculateDetailedBalances(expenses, settlements);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { balances, detailedBalances },
    });
  } catch (error) {
    console.error('Get balances error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Failed to calculate balances' },
      { status: 500 }
    );
  }
}
