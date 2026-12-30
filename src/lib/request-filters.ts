import * as z from "zod";

import { STATUSES, TEAMS, type WorkRequest } from "@/lib/request-model";

type SearchParamValue = string | string[] | undefined;

function firstValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

function optionalEnum<const T extends readonly [string, ...string[]]>(
  values: T,
) {
  return z.preprocess(firstValue, z.enum(values).optional()).catch(undefined);
}

export const requestFiltersSchema = z.object({
  team: optionalEnum(TEAMS),
  status: optionalEnum(STATUSES),
});

export type RequestFilters = z.infer<typeof requestFiltersSchema>;

export function parseRequestFilters(
  searchParams: Record<string, SearchParamValue>,
): RequestFilters {
  return requestFiltersSchema.parse(searchParams);
}

export function filterRequests(
  requests: readonly WorkRequest[],
  filters: RequestFilters,
): WorkRequest[] {
  return requests.filter(
    (request) =>
      (filters.team === undefined || request.team === filters.team) &&
      (filters.status === undefined || request.status === filters.status),
  );
}

export function requestsHref(filters: RequestFilters): string {
  const query = new URLSearchParams();
  if (filters.team) query.set("team", filters.team);
  if (filters.status) query.set("status", filters.status);
  const search = query.toString();
  return search ? `/requests?${search}` : "/requests";
}
