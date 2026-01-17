import { Collection, ObjectId } from 'mongodb';
import { getDatabase } from '../mongodb';
import { Expense, ExpensePayer, ExpenseSplit } from '../../types';

export async function getExpensesCollection(): Promise<Collection<Expense>> {
  const db = await getDatabase();
  return db.collection<Expense>('expenses');
}

export async function createExpense(
  tripId: string | ObjectId,
  description: string,
  amount: number,
  paidBy: ExpensePayer,
  splitBetween: ExpenseSplit[],
  currency: string = 'USD',
  date?: Date
): Promise<Expense> {
  const collection = await getExpensesCollection();

  const tId = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;

  const expense: Omit<Expense, '_id'> = {
    tripId: tId,
    description,
    amount,
    currency,
    paidBy,
    splitBetween,
    date: date || new Date(),
    createdAt: new Date(),
  };

  const result = await collection.insertOne(expense as Expense);

  return {
    _id: result.insertedId,
    ...expense,
  };
}

export async function findExpensesByTripId(tripId: string | ObjectId): Promise<Expense[]> {
  const collection = await getExpensesCollection();
  const id = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;

  return collection
    .find({ tripId: id })
    .sort({ date: -1, createdAt: -1 })
    .toArray();
}

export async function findExpensesByUserId(userId: string | ObjectId): Promise<Expense[]> {
  const collection = await getExpensesCollection();
  const id = typeof userId === 'string' ? new ObjectId(userId) : userId;

  return collection
    .find({
      $or: [
        { 'paidBy.userId': id },
        { 'splitBetween.userId': id },
      ],
    })
    .sort({ date: -1, createdAt: -1 })
    .toArray();
}

export async function deleteExpense(expenseId: string | ObjectId): Promise<boolean> {
  const collection = await getExpensesCollection();
  const id = typeof expenseId === 'string' ? new ObjectId(expenseId) : expenseId;

  const result = await collection.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function ensureExpenseIndexes(): Promise<void> {
  const collection = await getExpensesCollection();
  await collection.createIndex({ tripId: 1 });
  await collection.createIndex({ 'paidBy.userId': 1 });
  await collection.createIndex({ 'splitBetween.userId': 1 });
  await collection.createIndex({ date: -1 });
}
