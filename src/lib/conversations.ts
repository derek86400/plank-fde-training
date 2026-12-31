// Conversations kept in the browser. The parsed list is cached by the raw
// storage string, so an unchanged read keeps the same array reference.

import type { UIMessage } from "ai";

export type Conversation = {
  id: string;
  title: string;
  messages: UIMessage[];
};

const STORAGE_KEY = "workbot.conversations";
const EMPTY_CONVERSATIONS: Conversation[] = [];

let cachedRaw = "";
let cachedConversations: Conversation[] = EMPTY_CONVERSATIONS;
const listeners = new Set<() => void>();

export function getServerConversations(): Conversation[] {
  return EMPTY_CONVERSATIONS;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getConversations(): Conversation[] {
  if (typeof window === "undefined") {
    return EMPTY_CONVERSATIONS;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY) ?? "";
  if (raw === cachedRaw) {
    return cachedConversations;
  }

  cachedRaw = raw;
  cachedConversations = raw ? parseConversations(raw) : EMPTY_CONVERSATIONS;
  return cachedConversations;
}

export function saveConversations(conversations: readonly Conversation[]) {
  const next = [...conversations];
  const raw = JSON.stringify(next);
  window.localStorage.setItem(STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedConversations = next;
  emit();
}

export function upsert(input: {
  id: string;
  messages: UIMessage[];
}): Conversation[] {
  const current = getConversations();
  const existing = current.find((conversation) => conversation.id === input.id);
  const conversation: Conversation = {
    id: input.id,
    title: keptTitle(existing?.title, input.messages),
    messages: input.messages,
  };

  saveConversations([
    conversation,
    ...current.filter((item) => item.id !== input.id),
  ]);

  return getConversations();
}

function keptTitle(current: string | undefined, messages: UIMessage[]): string {
  if (current && current !== "New chat") {
    return current;
  }
  return firstQuestion(messages) || "New chat";
}

function firstQuestion(messages: UIMessage[]): string {
  for (const message of messages) {
    if (message.role !== "user") {
      continue;
    }
    for (const part of message.parts) {
      if (part.type === "text" && part.text.trim()) {
        return part.text.trim();
      }
    }
  }
  return "";
}

function parseConversations(raw: string): Conversation[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

function emit() {
  for (const listener of listeners) {
    listener();
  }
}
