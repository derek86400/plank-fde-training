import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";
import { LoaderCircle } from "lucide-react";

const RUNNING_LABELS: Record<string, string> = {
  calculator: "Calculating...",
  read_url: "Reading page...",
  save_note: "Saving note...",
  web_search: "Searching the web...",
};

export function ToolCall({ part }: { part: ToolUIPart | DynamicToolUIPart }) {
  const name = getToolName(part);
  const running =
    part.state === "input-streaming" || part.state === "input-available";

  return (
    <details className="rounded-lg border px-3 py-2 text-sm" open={running}>
      <summary className="flex cursor-pointer items-center gap-2 font-medium">
        {running ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : null}
        {toolCallLabel(name, part.state)}
      </summary>
      <div className="mt-2 space-y-2">
        {running ||
        part.state === "output-available" ||
        part.state === "output-error"
          ? inputBlock(part)
          : null}
        {part.state === "output-available" ? (
          <pre className="overflow-x-auto whitespace-pre-wrap">
            {formatValue(part.output)}
          </pre>
        ) : null}
        {part.state === "output-error" ? (
          <p className="text-destructive">{part.errorText}</p>
        ) : null}
      </div>
    </details>
  );
}

function toolCallLabel(
  name: string,
  state: ToolUIPart["state"] | DynamicToolUIPart["state"],
) {
  if (state === "input-streaming" || state === "input-available") {
    return RUNNING_LABELS[name] ?? `Running ${name}...`;
  }
  if (state === "output-available") {
    return `${name} finished`;
  }
  if (state === "output-error") {
    return `${name} failed`;
  }
  if (state === "output-denied") {
    return `${name} denied`;
  }
  if (state === "approval-requested") {
    return `${name} needs approval`;
  }
  return name;
}

function inputBlock(part: ToolUIPart | DynamicToolUIPart) {
  if (!("input" in part) || part.input === undefined) {
    return null;
  }

  return (
    <pre className="overflow-x-auto whitespace-pre-wrap">
      {formatValue(part.input)}
    </pre>
  );
}

function formatValue(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}
