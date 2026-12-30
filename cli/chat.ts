// Terminal chat for WorkBot. Flags choose the provider, model, and sampling
// settings; the session keeps the conversation.

import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import {
  ANTHROPIC_MODELS,
  OPENAI_MODELS,
  anthropic,
  defaultModel,
  openai,
  type Effort,
  type Provider,
  type ToolCall,
} from "@/lib/providers";
import { Session, type SessionCost } from "@/lib/session";

const PROVIDERS = ["anthropic", "openai"] as const;
const EFFORTS = ["none", "low", "medium", "high", "xhigh", "max"] as const;

export type ChatFlags = {
  provider: (typeof PROVIDERS)[number];
  model?: string;
  effort?: Effort;
  temperature?: number;
  maxTokens?: number;
};

export function parseChatFlags(argv: string[]): ChatFlags {
  const { values } = parseArgs({
    args: argv,
    strict: true,
    options: {
      provider: { type: "string", default: "anthropic" },
      model: { type: "string" },
      effort: { type: "string" },
      temperature: { type: "string" },
      "max-tokens": { type: "string" },
    },
  });

  const provider = values.provider ?? "anthropic";
  if (!isProviderName(provider)) {
    throw new Error(`Unknown provider "${provider}". Use anthropic or openai.`);
  }

  const flags: ChatFlags = { provider };

  if (values.model) {
    flags.model = values.model;
  }
  if (values.effort) {
    if (!isEffort(values.effort)) {
      throw new Error(
        `Unknown effort "${values.effort}". Use none, low, medium, high, xhigh, or max.`,
      );
    }
    flags.effort = values.effort;
  }
  if (values.temperature !== undefined) {
    flags.temperature = parseTemperature(values.temperature);
  }
  if (values["max-tokens"] !== undefined) {
    flags.maxTokens = parseMaxTokens(values["max-tokens"]);
  }

  return flags;
}

export function providerFromFlags(flags: ChatFlags): Provider {
  return providerNamed(flags.provider);
}

export type ChatCommandResult = {
  output?: string;
  send?: string;
  research?: string;
  exit?: boolean;
};

export function handleChatLine(
  session: Session,
  line: string,
): ChatCommandResult {
  const text = line.trim();
  if (!text) {
    return {};
  }
  if (!text.startsWith("/")) {
    return { send: text };
  }

  const space = text.indexOf(" ");
  const command = space === -1 ? text : text.slice(0, space);
  const rest = space === -1 ? "" : text.slice(space + 1).trim();

  switch (command) {
    case "/help":
      return { output: helpText() };
    case "/exit":
      return { exit: true };
    case "/cost":
      return { output: formatCost(session.cost()) };
    case "/system":
      if (!rest) {
        return { output: session.system };
      }
      session.system = rest;
      return { output: "System prompt updated." };
    case "/model":
      return { output: handleModelCommand(session, rest) };
    case "/research":
      if (!rest) {
        return { output: "Usage: /research <question>" };
      }
      return { research: rest };
    default:
      return {
        output: `Unknown command ${command}. Type /help for the list.`,
      };
  }
}

async function main() {
  const flags = parseChatFlags(process.argv.slice(2));
  const provider = providerFromFlags(flags);
  const session = new Session({
    provider,
    model: flags.model ?? defaultModel(provider.models).id,
    maxTokens: flags.maxTokens,
    temperature: flags.temperature,
    effort: flags.effort,
  });

  const rl = createInterface({ input: stdin, output: stdout });
  const interactive = Boolean(stdin.isTTY);

  try {
    for await (const line of rl) {
      const result = handleChatLine(session, line);
      if (result.exit) {
        break;
      }
      if (result.output) {
        stdout.write(`${result.output}\n`);
      } else if (result.send) {
        try {
          await writeTurn(session, result.send);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          stdout.write(`${message}\n`);
        }
      } else if (result.research) {
        try {
          await writeResearch(session, result.research);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : String(error);
          stdout.write(`${message}\n`);
        }
      }

      if (interactive) {
        stdout.write("> ");
      }
    }
  } finally {
    rl.close();
  }
}

export function formatToolCall(call: ToolCall): string {
  const line = `${call.name} ${JSON.stringify(call.input)}`;
  return stdout.isTTY ? `\x1b[2m${line}\x1b[0m` : line;
}

async function writeTurn(session: Session, text: string): Promise<void> {
  let wrote = false;
  let needsNewline = false;

  await session.send(
    text,
    (chunk) => {
      stdout.write(chunk);
      wrote = true;
      needsNewline = !chunk.endsWith("\n");
    },
    (call) => {
      if (needsNewline) {
        stdout.write("\n");
      }
      stdout.write(`${formatToolCall(call)}\n`);
      wrote = true;
      needsNewline = false;
    },
  );

  if (needsNewline || !wrote) {
    stdout.write("\n");
  }
}

async function writeResearch(
  session: Session,
  question: string,
): Promise<void> {
  let inputTokens = 0;
  let outputTokens = 0;
  let needsNewline = false;

  await session.research(question, {
    step(message) {
      stdout.write(`${formatStep(message)}\n`);
    },
    text(delta) {
      stdout.write(delta);
      needsNewline = !delta.endsWith("\n");
    },
    spend(_model, usage) {
      inputTokens += usage.inputTokens;
      outputTokens += usage.outputTokens;
    },
  });

  if (needsNewline) {
    stdout.write("\n");
  }
  stdout.write(`tokens: ${inputTokens} in, ${outputTokens} out\n`);
}

function formatStep(message: string): string {
  return stdout.isTTY ? `\x1b[2m${message}\x1b[0m` : message;
}

function handleModelCommand(session: Session, rest: string): string {
  if (!rest) {
    return listModels(session);
  }

  const [first, second, ...extra] = rest.split(/\s+/);
  if (!first || extra.length > 0) {
    return "Usage: /model [provider] [model]";
  }

  if (isProviderName(first)) {
    const provider = providerNamed(first);
    const model = second ?? defaultModel(provider.models).id;
    session.use(provider, model);
    return `Using ${provider.name} ${model}.`;
  }

  if (second) {
    return "Usage: /model [provider] [model]";
  }

  session.use(session.provider, first);
  return `Using ${session.provider.name} ${first}.`;
}

function listModels(session: Session): string {
  const lines = [
    formatProviderModels("anthropic", ANTHROPIC_MODELS, session),
    formatProviderModels("openai", OPENAI_MODELS, session),
    `current: ${session.provider.name} ${session.model}`,
  ];
  return lines.join("\n");
}

function formatProviderModels(
  name: string,
  models: readonly { id: string }[],
  session: Session,
): string {
  const ids = models.map((model) => {
    const current =
      session.provider.name === name && session.model === model.id ? " *" : "";
    return `  ${model.id}${current}`;
  });
  return `${name}\n${ids.join("\n")}`;
}

function formatCost(cost: SessionCost): string {
  const lines = [
    `tokens: ${cost.inputTokens} in, ${cost.outputTokens} out`,
    `cost: $${formatDollars(cost.dollars)}`,
  ];
  if (cost.unpricedModels.length > 0) {
    lines.push(`unpriced: ${cost.unpricedModels.join(", ")}`);
  }
  return lines.join("\n");
}

function formatDollars(dollars: number): string {
  if (dollars === 0) {
    return "0";
  }
  return dollars.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

function helpText(): string {
  return [
    "/model [provider] [model]  switch models, or list them with no arguments",
    "/system [text]             show or replace the system prompt",
    "/research <question>       answer from policies and sources, with citations",
    "/cost                      show tokens and dollars for this session",
    "/help                      show this list",
    "/exit                      leave the chat",
  ].join("\n");
}

function providerNamed(name: ChatFlags["provider"]): Provider {
  return name === "openai" ? openai() : anthropic();
}

function isProviderName(value: string): value is ChatFlags["provider"] {
  return (PROVIDERS as readonly string[]).includes(value);
}

function isEffort(value: string): value is Effort {
  return (EFFORTS as readonly string[]).includes(value);
}

function parseTemperature(value: string): number {
  const temperature = Number(value);
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 1) {
    throw new Error("Temperature must be a number from 0 to 1.");
  }
  return temperature;
}

function parseMaxTokens(value: string): number {
  const maxTokens = Number(value);
  if (!Number.isInteger(maxTokens) || maxTokens < 1) {
    throw new Error("Max tokens must be a positive integer.");
  }
  return maxTokens;
}

const entry = process.argv[1];
const isDirectRun = Boolean(
  entry && import.meta.url === pathToFileURL(entry).href,
);
if (isDirectRun) {
  if (stdin.isTTY) {
    stdout.write("> ");
  }
  main().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exitCode = 1;
  });
}
