import { afterEach, expect, test, vi } from "vitest";
import type { UIMessage } from "ai";

import {
  getConversations,
  getServerConversations,
  subscribe,
  upsert,
} from "@/lib/conversations";

const storage = new Map<string, string>();

afterEach(() => {
  storage.clear();
  window.localStorage.removeItem("workbot.conversations");
});

vi.stubGlobal("localStorage", {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => {
    storage.set(key, value);
  },
  removeItem: (key: string) => {
    storage.delete(key);
  },
});
vi.stubGlobal("window", {
  localStorage,
  addEventListener: () => {},
  removeEventListener: () => {},
});

function userMessage(text: string): UIMessage {
  return {
    id: text,
    role: "user",
    parts: [{ type: "text", text }],
  };
}

test("upsert titles a conversation from its first question and stores it", () => {
  upsert({
    id: "chat-1",
    messages: [userMessage("What is 1234 * 5678?"), userMessage("Thanks")],
  });

  const conversations = getConversations();

  expect(conversations).toEqual([
    {
      id: "chat-1",
      title: "What is 1234 * 5678?",
      messages: [userMessage("What is 1234 * 5678?"), userMessage("Thanks")],
    },
  ]);
  expect(getConversations()).toBe(conversations);
});

test("upsert keeps the first title and moves the conversation to the front", () => {
  upsert({ id: "older", messages: [userMessage("Older question")] });
  upsert({ id: "newer", messages: [userMessage("Newer question")] });
  upsert({
    id: "older",
    messages: [userMessage("Older question"), userMessage("A follow-up")],
  });

  expect(getConversations().map((conversation) => conversation.id)).toEqual([
    "older",
    "newer",
  ]);
  expect(getConversations()[0]?.title).toBe("Older question");
});

test("subscribe hears a saved conversation", () => {
  const heard = vi.fn();
  const stop = subscribe(heard);

  upsert({ id: "chat-1", messages: [userMessage("Hello")] });

  expect(heard).toHaveBeenCalledOnce();
  stop();
});

test("getServerConversations stays an empty list", () => {
  upsert({ id: "chat-1", messages: [userMessage("Hello")] });

  expect(getServerConversations()).toEqual([]);
  expect(getServerConversations()).toBe(getServerConversations());
});
