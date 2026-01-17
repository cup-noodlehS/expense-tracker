import { Expense, Settlement, TripBalances, UserBalance } from '../types';

/**
 * Calculate balances for all users in a trip based on expenses and settlements
 *
 * Logic:
 * 1. For each expense where user paid → others owe them
 * 2. For each expense where user is in splitBetween → they owe the payer
 * 3. For each settlement from user → reduce what they owe
 * 4. For each settlement to user → reduce what they're owed
 *
 * @param expenses - All expenses for the trip
 * @param settlements - All settlements for the trip
 * @returns Map of userId → { owes, isOwed, net }
 */
export function calculateTripBalances(
  expenses: Expense[],
  settlements: Settlement[]
): TripBalances {
  const balances: TripBalances = {};

  // Initialize balance tracking
  const initializeUser = (userId: string) => {
    if (!balances[userId]) {
      balances[userId] = {
        owes: 0,      // How much this user owes to others
        isOwed: 0,    // How much others owe to this user
        net: 0,       // Net balance (isOwed - owes)
      };
    }
  };

  // Process all expenses
  for (const expense of expenses) {
    const payerId = expense.paidBy.userId.toString();
    initializeUser(payerId);

    // For each person who should pay their share
    for (const split of expense.splitBetween) {
      const splitUserId = split.userId.toString();
      initializeUser(splitUserId);

      if (splitUserId !== payerId) {
        // This person owes the payer their share
        balances[splitUserId].owes += split.share;
        balances[payerId].isOwed += split.share;
      }
      // If splitUserId === payerId, they paid for themselves, no debt
    }
  }

  // Process all settlements (reduce balances)
  for (const settlement of settlements) {
    const fromId = settlement.from.userId.toString();
    const toId = settlement.to.userId.toString();

    initializeUser(fromId);
    initializeUser(toId);

    // Person 'from' paid back person 'to'
    // Reduce how much 'from' owes
    balances[fromId].owes -= settlement.amount;
    // Reduce how much 'to' is owed
    balances[toId].isOwed -= settlement.amount;
  }

  // Calculate net balances
  for (const userId in balances) {
    balances[userId].net = balances[userId].isOwed - balances[userId].owes;
  }

  return balances;
}

/**
 * Calculate balances for a specific user across all trips
 *
 * @param userId - The user to calculate balances for
 * @param allExpenses - All expenses across all trips where user is involved
 * @param allSettlements - All settlements across all trips where user is involved
 * @returns Array of balances with other users
 */
export function calculateUserBalances(
  userId: string,
  allExpenses: Expense[],
  allSettlements: Settlement[]
): UserBalance[] {
  // Map of otherUserId → balance (positive = they owe user, negative = user owes them)
  const balances: { [otherUserId: string]: { username: string; amount: number } } = {};

  // Process expenses
  for (const expense of expenses) {
    const payerId = expense.paidBy.userId.toString();

    if (payerId === userId) {
      // User paid, others owe them
      for (const split of expense.splitBetween) {
        const splitUserId = split.userId.toString();
        if (splitUserId !== userId) {
          if (!balances[splitUserId]) {
            balances[splitUserId] = { username: split.username, amount: 0 };
          }
          // Others owe user (positive balance)
          balances[splitUserId].amount += split.share;
        }
      }
    } else {
      // Someone else paid, check if user owes them
      const userSplit = expense.splitBetween.find(
        (s) => s.userId.toString() === userId
      );
      if (userSplit) {
        if (!balances[payerId]) {
          balances[payerId] = { username: expense.paidBy.username, amount: 0 };
        }
        // User owes payer (negative balance)
        balances[payerId].amount -= userSplit.share;
      }
    }
  }

  // Process settlements
  for (const settlement of allSettlements) {
    const fromId = settlement.from.userId.toString();
    const toId = settlement.to.userId.toString();

    if (fromId === userId) {
      // User paid someone back
      if (!balances[toId]) {
        balances[toId] = { username: settlement.to.username, amount: 0 };
      }
      // Reduce how much user owes (add to negative balance or reduce positive)
      balances[toId].amount += settlement.amount;
    } else if (toId === userId) {
      // Someone paid user back
      if (!balances[fromId]) {
        balances[fromId] = { username: settlement.from.username, amount: 0 };
      }
      // Reduce how much they owe user (reduce positive balance)
      balances[fromId].amount -= settlement.amount;
    }
  }

  // Convert to array and filter out zero balances
  return Object.entries(balances)
    .filter(([_, data]) => Math.abs(data.amount) > 0.01) // Filter out tiny floating point errors
    .map(([otherUserId, data]) => ({
      userId: otherUserId,
      username: data.username,
      balance: data.amount,
    }))
    .sort((a, b) => b.balance - a.balance); // Sort by balance (highest first)
}

/**
 * Get a user-friendly description of a balance
 *
 * @param balance - The balance amount (positive = they owe you, negative = you owe them)
 * @param username - The other user's username
 * @returns User-friendly description
 */
export function getBalanceDescription(balance: number, username: string): string {
  if (Math.abs(balance) < 0.01) {
    return `Settled up with ${username}`;
  } else if (balance > 0) {
    return `${username} owes you $${balance.toFixed(2)}`;
  } else {
    return `You owe ${username} $${Math.abs(balance).toFixed(2)}`;
  }
}
