"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";

import { Message } from "@/components/message";
import { Button } from "@/components/ui/button";

const BOTTOM_GAP_PX = 48;

export function Chat({ id }: { id: string }) {
  const { messages, sendMessage, status, stop } = useChat({ id });
  const listRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const [input, setInput] = useState("");

  useEffect(() => {
    const list = listRef.current;
    if (!list || !followRef.current) {
      return;
    }
    list.scrollTop = list.scrollHeight;
  }, [messages, status]);

  function onScroll() {
    const list = listRef.current;
    if (!list) {
      return;
    }
    const distance = list.scrollHeight - list.scrollTop - list.clientHeight;
    followRef.current = distance <= BOTTOM_GAP_PX;
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={listRef}
        onScroll={onScroll}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-6"
      >
        {messages.map((message) => (
          <Message key={message.id} message={message} />
        ))}
        {status === "submitted" ? (
          <div className="flex items-center" aria-live="polite">
            <span className="bg-carbon size-2 animate-pulse rounded-full" />
            <span className="sr-only">Waiting for a reply</span>
          </div>
        ) : null}
      </div>
      {status === "streaming" ? (
        <div className="px-5 pb-2">
          <Button type="button" variant="outline" onClick={() => stop()}>
            Stop
          </Button>
        </div>
      ) : null}
      <form
        className="flex gap-2 border-t px-5 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          const text = input.trim();
          if (!text || status !== "ready") {
            return;
          }
          followRef.current = true;
          void sendMessage({ text });
          setInput("");
        }}
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={status !== "ready"}
          placeholder="Ask WorkBot"
          className="border-input min-h-11 flex-1 rounded-lg border px-3 text-sm"
        />
        <Button type="submit" disabled={status !== "ready"}>
          Send
        </Button>
      </form>
    </div>
  );
}
