import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";

export function ToolCall({ part }: { part: ToolUIPart | DynamicToolUIPart }) {
  const name = getToolName(part);

  return (
    <details className="rounded-lg border px-3 py-2 text-sm">
      <summary className="cursor-pointer font-medium">{name}</summary>
      <div className="mt-2 space-y-2">
        {"input" in part && part.input !== undefined ? (
          <pre className="overflow-x-auto whitespace-pre-wrap">
            {JSON.stringify(part.input, null, 2)}
          </pre>
        ) : null}
        {part.state === "output-available" ? (
          <pre className="overflow-x-auto whitespace-pre-wrap">
            {typeof part.output === "string"
              ? part.output
              : JSON.stringify(part.output, null, 2)}
          </pre>
        ) : null}
        {part.state === "output-error" ? (
          <p className="text-destructive">{part.errorText}</p>
        ) : null}
      </div>
    </details>
  );
}
