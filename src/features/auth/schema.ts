import { z } from "zod";

export const loginSchema = z.strictObject({
  email: z.string().trim().email("Enter a valid email address.").max(255),
  password: z.string().min(1, "Enter your password."),
});

export const resendSchema = loginSchema.pick({ email: true });

const name = z.string().trim().min(1, "Enter your name.").max(50, "Use 50 characters or fewer.");

export const registerSchema = loginSchema.extend({
  first_name: name,
  last_name: name,
  password: z.string()
    .min(8, "Use at least 8 characters.")
    .regex(/[A-Z]/, "Include an uppercase letter.")
    .regex(/[a-z]/, "Include a lowercase letter.")
    .regex(/[0-9]/, "Include a number.")
    .regex(/[^a-zA-Z0-9\s]/, "Include a special character."),
});
