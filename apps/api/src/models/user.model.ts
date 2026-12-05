import { Schema, model, type Document, type Types } from 'mongoose';
import type { Language } from '@routine/shared';

export interface UserDocument extends Document {
  _id: Types.ObjectId;
  fullName: string;
  email: string;
  passwordHash: string;
  preferredLanguage: Language;
  timezone: string;
  dailyWaterTargetMl: number;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<UserDocument>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    preferredLanguage: {
      type: String,
      enum: ['ar', 'en'],
      default: 'en',
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
    dailyWaterTargetMl: {
      type: Number,
      default: 2500,
      min: 500,
      max: 8000,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const UserModel = model<UserDocument>('User', UserSchema);
