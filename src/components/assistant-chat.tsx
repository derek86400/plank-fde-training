"use client";

import { useRef, useSyncExternalStore } from "react";

import { Chat } from "@/components/chat";

function subscribeToBrowser() {
  return () => {};
}

function getServerConversationId() {
  return null;
}

export function AssistantChat() {
  const conversationId = useRef<string | null>(null);
  const id = useSyncExternalStore(
    subscribeToBrowser,
    () => {
      conversationId.current ??= crypto.randomUUID();
      return conversationId.current;
    },
    getServerConversationId,
  );

  if (!id) {
    return null;
  }

  return <Chat id={id} />;
}
