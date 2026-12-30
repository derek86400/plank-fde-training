// Terminal chat for WorkBot. Flags choose the provider, model, and sampling
// settings; the session keeps the conversation.

import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import {
  anthropic,
  defaultModel,
  openai,
  type Effort,
  type Provider,
} from "@/lib/providers";
import { Session } from "@/lib/session";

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
  return flags.provider === "openai" ? openai() : anthropic();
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
      const text = line.trim();
      if (!text) {
        if (interactive) {
          stdout.write("> ");
        }
        continue;
      }

      try {
        await session.send(text, (chunk) => {
          stdout.write(chunk);
        });
        stdout.write("\n");
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        stdout.write(`${message}\n`);
      }

      if (interactive) {
        stdout.write("> ");
      }
    }
  } finally {
    rl.close();
  }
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
