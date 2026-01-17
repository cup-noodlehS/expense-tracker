import { Collection, ObjectId } from 'mongodb';
import { getDatabase } from '../mongodb';
import { User } from '../../types';

export async function getUsersCollection(): Promise<Collection<User>> {
  const db = await getDatabase();
  return db.collection<User>('users');
}

export async function createUser(
  username: string,
  passwordHash: string,
  isAdmin: boolean = false
): Promise<User> {
  const collection = await getUsersCollection();

  const user: Omit<User, '_id'> = {
    username,
    passwordHash,
    isAdmin,
    createdAt: new Date(),
  };

  const result = await collection.insertOne(user as User);

  return {
    _id: result.insertedId,
    ...user,
  };
}

export async function findUserByUsername(username: string): Promise<User | null> {
  const collection = await getUsersCollection();
  return collection.findOne({ username });
}

export async function findUserById(userId: string | ObjectId): Promise<User | null> {
  const collection = await getUsersCollection();
  const id = typeof userId === 'string' ? new ObjectId(userId) : userId;
  return collection.findOne({ _id: id });
}

export async function searchUsers(query: string): Promise<Array<Omit<User, 'passwordHash'>>> {
  const collection = await getUsersCollection();
  return collection
    .find({
      username: { $regex: query, $options: 'i' },
    })
    .project<Omit<User, 'passwordHash'>>({ passwordHash: 0 }) // Don't return password hashes
    .toArray();
}

export async function updateUserPassword(
  userId: string | ObjectId,
  newPasswordHash: string
): Promise<boolean> {
  const collection = await getUsersCollection();
  const id = typeof userId === 'string' ? new ObjectId(userId) : userId;
  const result = await collection.updateOne(
    { _id: id },
    { $set: { passwordHash: newPasswordHash } }
  );
  return result.modifiedCount > 0;
}

export async function ensureUserIndexes(): Promise<void> {
  const collection = await getUsersCollection();
  await collection.createIndex({ username: 1 }, { unique: true });
}
