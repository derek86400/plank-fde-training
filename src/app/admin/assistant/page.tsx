import type { Metadata } from "next";

import { AssistantChat } from "@/components/assistant-chat";

export const metadata: Metadata = {
  title: "Assistant",
  description: "Ask WorkBot from the admin console.",
};

export default function AssistantPage() {
  return (
    <>
      <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight">
        Assistant
      </h1>
      <div className="mt-8 flex h-[32rem] flex-col overflow-hidden rounded-xl border">
        <AssistantChat />
      </div>
    </>
  );
}
