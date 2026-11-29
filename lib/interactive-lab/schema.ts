import { z } from "zod";

export const LAB_MAX_HTML_CHARS = 30_000;

export const InteractiveLabSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  html: z.string().min(1).max(LAB_MAX_HTML_CHARS),
});

export type InteractiveLabData = z.infer<typeof InteractiveLabSchema>;
