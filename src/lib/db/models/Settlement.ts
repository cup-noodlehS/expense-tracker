import { Collection, ObjectId } from 'mongodb';
import { getDatabase } from '../mongodb';
import { Settlement, SettlementUser } from '../../types';

export async function getSettlementsCollection(): Promise<Collection<Settlement>> {
  const db = await getDatabase();
  return db.collection<Settlement>('settlements');
}

export async function createSettlement(
  tripId: string | ObjectId,
  from: SettlementUser,
  to: SettlementUser,
  amount: number,
  settledAt?: Date,
  note?: string
): Promise<Settlement> {
  const collection = await getSettlementsCollection();

  const tId = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;

  const settlement: Omit<Settlement, '_id'> = {
    tripId: tId,
    from,
    to,
    amount,
    note,
    settledAt: settledAt || new Date(),
    createdAt: new Date(),
  };

  const result = await collection.insertOne(settlement as Settlement);

  return {
    _id: result.insertedId,
    ...settlement,
  };
}

export async function findSettlementsByTripId(tripId: string | ObjectId): Promise<Settlement[]> {
  const collection = await getSettlementsCollection();
  const id = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;

  return collection
    .find({ tripId: id })
    .sort({ settledAt: -1, createdAt: -1 })
    .toArray();
}

export async function findSettlementsByUserId(userId: string | ObjectId): Promise<Settlement[]> {
  const collection = await getSettlementsCollection();
  const id = typeof userId === 'string' ? new ObjectId(userId) : userId;

  return collection
    .find({
      $or: [
        { 'from.userId': id },
        { 'to.userId': id },
      ],
    })
    .sort({ settledAt: -1, createdAt: -1 })
    .toArray();
}

export async function ensureSettlementIndexes(): Promise<void> {
  const collection = await getSettlementsCollection();
  await collection.createIndex({ tripId: 1 });
  await collection.createIndex({ 'from.userId': 1 });
  await collection.createIndex({ 'to.userId': 1 });
  await collection.createIndex({ settledAt: -1 });
}
