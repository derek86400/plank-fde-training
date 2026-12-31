"use client";

import { useEffect, useState } from "react";

import { Chat } from "@/components/chat";

export function AssistantChat() {
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    setId(crypto.randomUUID());
  }, []);

  if (!id) {
    return null;
  }

  return <Chat id={id} />;
}
