import { z } from 'zod';
import { SPECIALIZATIONS } from './config.js';
import { ApiError } from './errors.js';

const name = z.string().trim().min(2, 'Enter your full name').max(80);
const phone = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number');

const doctorFields = {
  specialization: z.enum(SPECIALIZATIONS, 'Choose a specialization'),
  qualification: z.string().trim().min(2, 'Enter your qualification').max(120),
  experience: z.coerce.number('Enter years of experience').int().min(0).max(60),
  fee: z.coerce.number('Enter a consultation fee').int().min(1, 'Fee must be at least ₹1').max(20000),
  bio: z.string().trim().max(600).default(''),
};

const account = {
  name,
  phone,
  email: z.email('Enter a valid email address').trim().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
};

export const registerSchema = z.discriminatedUnion('role', [
  z.object({ role: z.literal('patient'), ...account }),
  z.object({ role: z.literal('doctor'), ...account, ...doctorFields }),
]);

export const patientProfileSchema = z.object({
  name,
  phone,
  gender: z.enum(['', 'Female', 'Male', 'Other']).default(''),
  dob: z.union([z.literal(''), z.iso.date('Enter a valid date of birth')]).default(''),
  address: z.string().trim().max(200).default(''),
});

export const doctorProfileSchema = z.object({ name, phone, ...doctorFields });
export const adminProfileSchema = z.object({ name, phone });

export const dateSchema = z.iso.date('Enter a valid date');
export const daySlotsSchema = z.object({
  // Slots are 30 minutes long and start on the hour or half hour, so they never overlap.
  times: z.array(z.string().regex(/^([01]\d|2[0-3]):(00|30)$/, 'Invalid slot time')).max(48),
});

export const bookingSchema = z.object({
  doctorId: z.string().regex(/^[\w-]+$/),
  slotId: z.string().regex(/^\d{4}-\d{2}-\d{2}_\d{4}$/, 'Choose a slot'),
  reason: z.string().trim().min(3, 'Describe the reason for your visit').max(300),
});

export const settleSchema = z.object({ outcome: z.enum(['success', 'failure']) });
export const verificationSchema = z.object({ verification: z.enum(['approved', 'rejected']) });
export const statusSchema = z.object({ status: z.enum(['active', 'disabled']) });

export function parse(schema, value) {
  const result = schema.safeParse(value ?? {});
  if (!result.success) throw new ApiError(400, result.error.issues[0].message);
  return result.data;
}
