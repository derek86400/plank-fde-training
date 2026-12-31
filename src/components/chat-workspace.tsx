"use client";

import { useRef, useState, useSyncExternalStore } from "react";

import { Chat } from "@/components/chat";
import { Conversations } from "@/components/conversations";
import {
  getConversations,
  getServerConversations,
  subscribe,
  upsert,
} from "@/lib/conversations";

function getServerConversationId() {
  return null;
}

export function ChatWorkspace() {
  const conversations = useSyncExternalStore(
    subscribe,
    getConversations,
    getServerConversations,
  );
  const bootId = useRef<string | null>(null);
  const initialId = useSyncExternalStore(
    subscribe,
    () => {
      bootId.current ??= getConversations()[0]?.id ?? crypto.randomUUID();
      return bootId.current;
    },
    getServerConversationId,
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeId = selectedId ?? initialId;
  const active = conversations.find(
    (conversation) => conversation.id === activeId,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <Conversations
        conversations={conversations}
        activeId={activeId ?? ""}
        onSelect={setSelectedId}
        onNew={() => setSelectedId(crypto.randomUUID())}
      />
      <div className="mx-auto flex min-h-0 w-full max-w-3xl min-w-0 flex-1 flex-col">
        {activeId ? (
          <Chat
            key={activeId}
            id={activeId}
            messages={active?.messages}
            onMessages={(messages) => upsert({ id: activeId, messages })}
          />
        ) : null}
      </div>
    </div>
  );
}
