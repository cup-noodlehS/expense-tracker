import { Collection, ObjectId } from 'mongodb';
import { getDatabase } from '../mongodb';
import { Trip, TripMember } from '../../types';

export async function getTripsCollection(): Promise<Collection<Trip>> {
  const db = await getDatabase();
  return db.collection<Trip>('trips');
}

export async function createTrip(
  name: string,
  createdBy: string | ObjectId,
  members: TripMember[],
  description?: string
): Promise<Trip> {
  const collection = await getTripsCollection();

  const creatorId = typeof createdBy === 'string' ? new ObjectId(createdBy) : createdBy;

  const trip: Omit<Trip, '_id'> = {
    name,
    description,
    members,
    createdBy: creatorId,
    createdAt: new Date(),
    isActive: true,
  };

  const result = await collection.insertOne(trip as Trip);

  return {
    _id: result.insertedId,
    ...trip,
  };
}

export async function findTripById(tripId: string | ObjectId): Promise<Trip | null> {
  const collection = await getTripsCollection();
  const id = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;
  return collection.findOne({ _id: id, isActive: true });
}

export async function findTripsByUserId(userId: string | ObjectId): Promise<Trip[]> {
  const collection = await getTripsCollection();
  const id = typeof userId === 'string' ? new ObjectId(userId) : userId;

  return collection
    .find({
      'members.userId': id,
      isActive: true,
    })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function findAllTrips(): Promise<Trip[]> {
  const collection = await getTripsCollection();
  return collection
    .find({ isActive: true })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function updateTrip(
  tripId: string | ObjectId,
  updates: { name?: string; description?: string }
): Promise<boolean> {
  const collection = await getTripsCollection();
  const id = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;

  const result = await collection.updateOne(
    { _id: id },
    { $set: updates }
  );

  return result.modifiedCount > 0;
}

export async function deleteTrip(tripId: string | ObjectId): Promise<boolean> {
  const collection = await getTripsCollection();
  const id = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;

  // Soft delete
  const result = await collection.updateOne(
    { _id: id },
    { $set: { isActive: false } }
  );

  return result.modifiedCount > 0;
}

export async function removeMemberFromTrip(
  tripId: string | ObjectId,
  userId: string | ObjectId
): Promise<boolean> {
  const collection = await getTripsCollection();
  const tId = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;
  const uId = typeof userId === 'string' ? new ObjectId(userId) : userId;

  const result = await collection.updateOne(
    { _id: tId },
    { $pull: { members: { userId: uId } } }
  );

  return result.modifiedCount > 0;
}

export async function addMembersToTrip(
  tripId: string | ObjectId,
  newMembers: TripMember[]
): Promise<boolean> {
  const collection = await getTripsCollection();
  const id = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;

  const result = await collection.updateOne(
    { _id: id },
    { $push: { members: { $each: newMembers } } }
  );

  return result.modifiedCount > 0;
}

export async function isTripMember(
  tripId: string | ObjectId,
  userId: string | ObjectId
): Promise<boolean> {
  const collection = await getTripsCollection();
  const tId = typeof tripId === 'string' ? new ObjectId(tripId) : tripId;
  const uId = typeof userId === 'string' ? new ObjectId(userId) : userId;

  const trip = await collection.findOne({
    _id: tId,
    'members.userId': uId,
  });

  return trip !== null;
}

export async function ensureTripIndexes(): Promise<void> {
  const collection = await getTripsCollection();
  await collection.createIndex({ 'members.userId': 1 });
  await collection.createIndex({ createdBy: 1 });
}
