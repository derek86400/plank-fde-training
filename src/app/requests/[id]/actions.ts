"use server";

import { refresh } from "next/cache";
import { notFound } from "next/navigation";

import { track } from "@/lib/analytics";
import { statusSchema } from "@/lib/request-model";
import { updateRequest } from "@/lib/requests";

export async function changeStatus(
  id: string,
  formData: FormData,
): Promise<void> {
  const status = statusSchema.safeParse(formData.get("status"));

  if (!status.success) {
    throw new Error("Invalid status");
  }

  const updated = await updateRequest(id, status.data);

  if (!updated) {
    notFound();
  }

  await track("status_changed", {
    requestId: updated.id,
    team: updated.team,
  });
  refresh();
}
