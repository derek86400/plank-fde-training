"use client";

import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { Conversation } from "@/lib/conversations";
import { cn } from "@/lib/utils";

export function Conversations({
  conversations,
  activeId,
  onSelect,
  onNew,
}: {
  conversations: readonly Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const listed = conversations.some(
    (conversation) => conversation.id === activeId,
  );

  return (
    <>
      <div className="flex items-center gap-2 border-b px-4 py-3 md:hidden">
        <NativeSelect
          aria-label="Conversations"
          className="w-full min-w-0 flex-1"
          value={listed ? activeId : ""}
          onChange={(event) => {
            if (event.target.value) {
              onSelect(event.target.value);
            }
          }}
        >
          {listed ? null : (
            <NativeSelectOption value="">New chat</NativeSelectOption>
          )}
          {conversations.map((conversation) => (
            <NativeSelectOption key={conversation.id} value={conversation.id}>
              {conversation.title}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="button" variant="outline" onClick={onNew}>
          New chat
        </Button>
      </div>
      <aside className="hidden w-64 shrink-0 flex-col border-r md:flex">
        <div className="border-b p-3">
          <Button type="button" className="w-full" onClick={onNew}>
            New chat
          </Button>
        </div>
        <nav
          aria-label="Conversations"
          className="min-h-0 flex-1 overflow-y-auto p-2"
        >
          <ul className="flex flex-col gap-1">
            {conversations.map((conversation) => {
              const current = conversation.id === activeId;
              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    aria-current={current ? "page" : undefined}
                    onClick={() => onSelect(conversation.id)}
                    className={cn(
                      "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm",
                      current
                        ? "bg-muted text-carbon-ink font-medium"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-carbon-ink",
                    )}
                  >
                    <span className="truncate">{conversation.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
    </>
  );
}
