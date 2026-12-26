import { z } from 'zod';
import { allergenSchema, citySchema, dietSchema } from './vocabulary.js';

const budget = z.int().positive().max(100_000);

/** `POST /api/eval/token`, exactly as the brief states it. */
export const evalTokenRequestSchema = z.object({
  diet: dietSchema,
  allergens: z.array(z.string().max(40)).max(20).default([]),
  city: z.string().max(60),
  budget: budget.nullish(),
});

const email = z.email().max(200);
const password = z.string().min(8).max(200);

export const signupRequestSchema = evalTokenRequestSchema.extend({
  email,
  password,
  name: z.string().trim().min(1).max(80),
});
export const loginRequestSchema = z.object({ email, password });

export const profileUpdateSchema = evalTokenRequestSchema.extend({
  name: z.string().trim().max(80).default(''),
});

export const addressRequestSchema = z.object({
  label: z.string().trim().min(1).max(40),
  line: z.string().trim().min(1).max(200),
  lat: z.number().min(6).max(38),
  lng: z.number().min(68).max(98),
});

export const addressSchema = addressRequestSchema.extend({
  id: z.uuid(),
  is_default: z.boolean(),
});

export const profileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  diet: dietSchema,
  allergens: z.array(allergenSchema),
  city: citySchema,
  budget: budget.nullable(),
  version: z.int(),
});
export type Profile = z.infer<typeof profileSchema>;

/** What identity signs for one request. The other services trust only this, never an argument. */
export const userContextSchema = z.object({
  sub: z.uuid(),
  name: z.string().default(''),
  diet: dietSchema,
  allergens: z.array(allergenSchema),
  city: citySchema,
  budget: budget.nullable(),
  profile_version: z.int(),
  location: z.object({ lat: z.number(), lng: z.number(), label: z.string() }),
  /** True for a connected outside assistant: its orders wait for the user on the website. */
  approval_required: z.boolean().default(false),
  exp: z.int(),
});
export type UserContext = z.infer<typeof userContextSchema>;
