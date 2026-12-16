import { z } from "zod";

const id = z.number().int().positive("Select a company.");
const date = z.iso.date("Enter a valid calendar date.");
const url = z.url({ protocol: /^https?$/, error: "Use a full HTTP or HTTPS URL." });

// ApplyTrack needs a title, company and status to identify and group a new entry.
export const applicationInput = z.strictObject({
  job_title: z.string().trim().min(1, "Enter a job title."),
  company: id,
  status: z.string().trim().min(1, "Enter a status."),
  applied_date: z.union([date, z.literal("")]).optional(),
  follow_up_date: z.union([date, z.literal("")]).optional(),
  job_url: z.union([url, z.literal("")]).optional(),
  notes: z.string().optional(),
});

export const application = z.object({
  id,
  company: id.nullish(),
  job_title: z.string().nullish(),
  status: z.string().nullish(),
  applied_date: z.union([date, z.literal("")]).nullish(),
  follow_up_date: z.union([date, z.literal("")]).nullish(),
  job_url: z.string().nullish(),
  notes: z.string().nullish(),
});

export type Application = z.infer<typeof application>;
export type ApplicationValues = z.infer<typeof applicationInput>;
