"use server";

import { redirect } from "next/navigation";
import * as z from "zod";

import { track } from "@/lib/analytics";
import { createRequestSchema } from "@/lib/request-model";
import { createRequest } from "@/lib/requests";

export type RequestFormValues = {
  title: string;
  details: string;
  team: string;
  priority: string;
};

export type RequestFormState = {
  errors: {
    title?: string[];
    details?: string[];
    team?: string[];
    priority?: string[];
  };
  values: RequestFormValues;
  revision: number;
};

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function submitRequest(
  _prevState: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  const values: RequestFormValues = {
    title: readField(formData, "title"),
    details: readField(formData, "details"),
    team: readField(formData, "team"),
    priority: readField(formData, "priority"),
  };

  const parsed = createRequestSchema.safeParse({
    title: values.title,
    details: values.details,
    team: values.team,
    priority: values.priority === "" ? undefined : values.priority,
  });

  if (!parsed.success) {
    return {
      errors: z.flattenError(parsed.error).fieldErrors,
      values,
      revision: _prevState.revision + 1,
    };
  }

  const request = await createRequest(parsed.data);
  await track("request_submitted", {
    requestId: request.id,
    team: request.team,
  });
  redirect("/requests");
}
