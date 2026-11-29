import { z } from "zod";
import { LAB_MAX_HTML_CHARS } from "./prompts";

export const InteractiveLabSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  html: z.string().min(1).max(LAB_MAX_HTML_CHARS),
});

export type InteractiveLabData = z.infer<typeof InteractiveLabSchema>;
