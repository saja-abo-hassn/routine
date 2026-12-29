import { z } from 'zod';

export const PillarKeySchema = z.enum(['health', 'work', 'spiritual', 'self_care', 'culture']);
export type PillarKey = z.infer<typeof PillarKeySchema>;

export const DateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((value) => {
    const [yearText, monthText, dayText] = value.split('-');
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, 'Invalid calendar date');

export const MonthKeySchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format');

export const Time24Schema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:mm 24-hour format');

export const EntityIdSchema = z
  .string()
  .trim()
  .min(1, 'Identifier is required')
  .max(128, 'Identifier is too long');

export const SafeHttpUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL is too long')
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Please provide a valid http:// or https:// URL');

export type DateKey = z.infer<typeof DateKeySchema>;
export type MonthKey = z.infer<typeof MonthKeySchema>;
