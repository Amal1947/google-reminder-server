// models/User.ts
import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  googleId: string;
  email: string;
  name?: string;
  refreshToken: string;        // refresh token from Google OAuth
  phoneNumber?: string;       // E.164 format (e.g. +919876543210)
  lastCallAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  googleId: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  name: { type: String },
  refreshToken: { type: String, required: true },
  phoneNumber: { type: String, default: null },
  lastCallAt: { type: Date, default: null },
}, { timestamps: true });

export const User = model<IUser>('User', UserSchema);