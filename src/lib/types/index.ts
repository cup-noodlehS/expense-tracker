import { z } from 'zod';
import { ObjectId } from 'mongodb';

// ============================================================================
// Database Types
// ============================================================================

export interface User {
  _id: ObjectId;
  username: string;
  passwordHash: string;
  isAdmin: boolean;
  createdAt: Date;
}

export interface TripMember {
  userId: ObjectId;
  username: string;
  joinedAt: Date;
}

export interface Trip {
  _id: ObjectId;
  name: string;
  description?: string;
  members: TripMember[];
  createdBy: ObjectId;
  createdAt: Date;
  isActive: boolean;
}

export interface ExpensePayer {
  userId: ObjectId;
  username: string;
}

export interface ExpenseSplit {
  userId: ObjectId;
  username: string;
  share: number;
}

export interface Expense {
  _id: ObjectId;
  tripId: ObjectId;
  description: string;
  amount: number;
  currency: string;
  paidBy: ExpensePayer;
  splitBetween: ExpenseSplit[];
  date: Date;
  createdAt: Date;
}

export interface SettlementUser {
  userId: ObjectId;
  username: string;
}

export interface Settlement {
  _id: ObjectId;
  tripId: ObjectId;
  from: SettlementUser;
  to: SettlementUser;
  amount: number;
  note?: string;
  settledAt: Date;
  createdAt: Date;
}

// ============================================================================
// Zod Validation Schemas
// ============================================================================

// Auth Schemas
export const RegisterSchema = z.object({
  username: z.string().min(3, 'Username must be at least 3 characters').max(20, 'Username must be at most 20 characters').regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100, 'Password is too long'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export const LoginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

// Trip Schemas
export const CreateTripSchema = z.object({
  name: z.string().min(1, 'Trip name is required').max(100, 'Trip name is too long'),
  description: z.string().max(500, 'Description is too long').optional(),
  memberIds: z.array(z.string()).min(1, 'At least one member is required'),
});

export const AddMembersSchema = z.object({
  userIds: z.array(z.string()).min(1, 'At least one user is required'),
});

// Expense Schemas
export const CreateExpenseSchema = z.object({
  description: z.string().min(1, 'Description is required').max(200, 'Description is too long'),
  amount: z.number().positive('Amount must be positive').finite(),
  currency: z.string().default('USD'),
  splitWithUserIds: z.array(z.string()).min(1, 'Select at least one member to split with'),
  date: z.string().datetime().optional(),
});

// Settlement Schemas
export const CreateSettlementSchema = z.object({
  toUserId: z.string().min(1, 'Recipient is required'),
  amount: z.number().positive('Amount must be positive').finite(),
  note: z.string().max(200, 'Note is too long').optional(),
  settledAt: z.string().datetime().optional(),
});

// ============================================================================
// Type Inference from Zod Schemas
// ============================================================================

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type CreateTripInput = z.infer<typeof CreateTripSchema>;
export type AddMembersInput = z.infer<typeof AddMembersSchema>;
export type CreateExpenseInput = z.infer<typeof CreateExpenseSchema>;
export type CreateSettlementInput = z.infer<typeof CreateSettlementSchema>;

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface UserBalance {
  userId: string;
  username: string;
  balance: number; // Positive = they owe you, Negative = you owe them
}

export interface TripBalances {
  [userId: string]: {
    owes: number;      // Total amount user owes to others
    isOwed: number;    // Total amount others owe to user
    net: number;       // Net balance (isOwed - owes)
  };
}
