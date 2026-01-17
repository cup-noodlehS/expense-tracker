// Export all models
export * from './User';
export * from './Trip';
export * from './Expense';
export * from './Settlement';

import {
  ensureUserIndexes,
  ensureTripIndexes,
  ensureExpenseIndexes,
  ensureSettlementIndexes,
} from '.';

/**
 * Initialize all database indexes
 * Call this once when the application starts
 */
export async function initializeIndexes(): Promise<void> {
  try {
    await Promise.all([
      ensureUserIndexes(),
      ensureTripIndexes(),
      ensureExpenseIndexes(),
      ensureSettlementIndexes(),
    ]);
    console.log('✓ Database indexes initialized successfully');
  } catch (error) {
    console.error('✗ Error initializing database indexes:', error);
    throw error;
  }
}
