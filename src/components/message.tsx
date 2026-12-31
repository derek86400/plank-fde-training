import { isToolUIPart, type UIMessage } from "ai";

import { Markdown } from "@/components/markdown";
import { ToolCall } from "@/components/tool-call";

export function Message({ message }: { message: UIMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="bg-canary text-carbon-ink max-w-[85%] rounded-2xl px-4 py-2">
          {message.parts.map((part, index) =>
            part.type === "text" ? (
              <p key={index} className="whitespace-pre-wrap">
                {part.text}
              </p>
            ) : null,
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-w-[85%] flex-col gap-3">
      {message.parts.map((part, index) => {
        if (part.type === "text") {
          return <Markdown key={index} source={part.text} />;
        }
        if (isToolUIPart(part)) {
          return <ToolCall key={part.toolCallId} part={part} />;
        }
        return null;
      })}
    </div>
  );
}
