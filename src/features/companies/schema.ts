import { z } from "zod";

export const companyInput = z.strictObject({
  name: z.string().trim().min(1, "Enter a company name."),
});

export type CompanyInput = z.infer<typeof companyInput>;

export const company = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  created_at: z.string().nullish(),
  updated_at: z.string().nullish(),
});

export type Company = z.infer<typeof company>;
