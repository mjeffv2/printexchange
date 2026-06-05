import { z } from "zod";

export const EXCHANGE_SCOPES = ["LOCAL", "REGIONAL", "INTERNATIONAL"] as const;
export type ExchangeScopeValue = (typeof EXCHANGE_SCOPES)[number];

export const SCOPE_LABELS: Record<ExchangeScopeValue, string> = {
  LOCAL: "Local",
  REGIONAL: "Regional",
  INTERNATIONAL: "International",
};

export const SCOPE_DESCRIPTIONS: Record<ExchangeScopeValue, string> = {
  LOCAL: "Exchange with people in your own city or area.",
  REGIONAL: "Exchange within a wider region, e.g. the EU.",
  INTERNATIONAL: "Exchange with photographers anywhere in the world.",
};

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(80),
  email: z.email("Enter a valid email address.").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(100),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(80),
  bio: z.string().trim().max(500).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  country: z.string().trim().max(80).optional().or(z.literal("")),
  region: z.string().trim().max(80).optional().or(z.literal("")),
  preferences: z.array(z.enum(EXCHANGE_SCOPES)).default([]),
});

export const exchangeSchema = z.object({
  name: z.string().trim().min(1, "Give the exchange a name.").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  scope: z.enum(EXCHANGE_SCOPES),
  region: z.string().trim().max(80).optional().or(z.literal("")),
  signupDeadline: z.string().trim().optional().or(z.literal("")),
});

export const trackingNoteSchema = z
  .string()
  .trim()
  .max(200, "Keep the note under 200 characters.")
  .optional()
  .or(z.literal(""));

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ExchangeInput = z.infer<typeof exchangeSchema>;
