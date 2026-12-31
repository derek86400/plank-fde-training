import * as z from "zod";

export const chatRequestSchema = z.object({
  id: z.string().min(1),
  messages: z.array(z.unknown()),
});

export const chatErrorResponseSchema = z.object({
  issues: z.array(z.unknown()),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatErrorResponse = z.infer<typeof chatErrorResponseSchema>;
