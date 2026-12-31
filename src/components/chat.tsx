"use client";

import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";

import { Message } from "@/components/message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const BOTTOM_GAP_PX = 48;

export function Chat({
  id,
  messages: initialMessages,
  onMessages,
}: {
  id: string;
  messages?: UIMessage[];
  onMessages?: (messages: UIMessage[]) => void;
}) {
  const { messages, sendMessage, status, stop } = useChat({
    id,
    messages: initialMessages,
    onFinish: ({ messages: finished }) => onMessages?.(finished),
  });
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

  function send() {
    const text = input.trim();
    if (!text || status !== "ready") {
      return;
    }
    followRef.current = true;
    void sendMessage({ text });
    setInput("");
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
        className="flex items-end gap-2 border-t px-5 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey) {
              return;
            }
            if (event.nativeEvent.isComposing) {
              return;
            }
            event.preventDefault();
            send();
          }}
          disabled={status !== "ready"}
          placeholder="Ask WorkBot"
          rows={1}
          className="max-h-40 min-h-11 flex-1 resize-none"
        />
        <Button type="submit" disabled={status !== "ready"}>
          Send
        </Button>
      </form>
    </div>
  );
}
