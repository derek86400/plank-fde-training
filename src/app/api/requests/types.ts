import * as z from "zod";

import { createRequestSchema, workRequestSchema } from "@/lib/request-model";

export const requestsRequestSchema = createRequestSchema;

export const getRequestsResponseSchema = z.array(workRequestSchema);

export const postRequestsResponseSchema = workRequestSchema;

export const requestsErrorResponseSchema = z.object({
  issues: z.array(z.unknown()),
});

export type RequestsRequest = z.infer<typeof requestsRequestSchema>;
export type GetRequestsResponse = z.infer<typeof getRequestsResponseSchema>;
export type PostRequestsResponse = z.infer<typeof postRequestsResponseSchema>;
export type RequestsErrorResponse = z.infer<typeof requestsErrorResponseSchema>;
