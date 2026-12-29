import * as z from "zod";

export const echoRequestSchema = z.object({
  message: z.string().trim().min(1),
});

export const echoResponseSchema = z.object({
  message: z.string().min(1),
});

export const echoErrorResponseSchema = z.object({
  issues: z.array(z.unknown()),
});

export type EchoRequest = z.infer<typeof echoRequestSchema>;
export type EchoResponse = z.infer<typeof echoResponseSchema>;
export type EchoErrorResponse = z.infer<typeof echoErrorResponseSchema>;
