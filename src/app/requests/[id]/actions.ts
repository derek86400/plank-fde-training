"use server";

import { refresh } from "next/cache";
import { notFound } from "next/navigation";

import { statusSchema } from "@/lib/request-model";
import { updateRequestStatus } from "@/lib/requests";

export async function changeStatus(
  id: string,
  formData: FormData,
): Promise<void> {
  const status = statusSchema.safeParse(formData.get("status"));

  if (!status.success) {
    throw new Error("Invalid status");
  }

  const updated = await updateRequestStatus(id, status.data);

  if (!updated) {
    notFound();
  }

  refresh();
}
