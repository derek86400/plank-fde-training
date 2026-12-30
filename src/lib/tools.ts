// Tools a model can call. The shared run function parses input before any tool runs.

import * as z from "zod";

import { evaluate } from "@/lib/calculator";
import { getBraveSearchKey } from "@/lib/config";
import { saveNote } from "@/lib/notes";
import { readPage, searchWeb } from "@/lib/web";

export type Tool<Schema extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  input: Schema;
  run(input: z.output<Schema>): string | Promise<string>;
};

export function tool<Schema extends z.ZodType>(
  definition: Tool<Schema>,
): Tool<Schema> {
  return definition;
}

export function jsonSchema(definition: Tool): {
  type: "object";
  [key: string]: unknown;
} {
  const schema = z.toJSONSchema(definition.input) as Record<string, unknown>;
  delete schema.$schema;
  return { type: "object", ...schema };
}

const calculator = tool({
  name: "calculator",
  description:
    "Call it for any calculation, even a simple one such as a total, difference, percentage, or 1234 * 5678. Evaluates + - * / % ^ and parentheses exactly. Do not work the numbers out yourself.",
  input: z.object({
    expression: z.string().min(1).describe("The expression to evaluate."),
  }),
  run({ expression }) {
    return String(evaluate(expression));
  },
});

const readUrl = tool({
  name: "read_url",
  description:
    "Call it when the user shares a link, asks what a public page says, or when a search result needs to be read before quoting it. Fetches the page and returns its text. Only public http and https pages can be read.",
  input: z.object({
    url: z.string().min(1).describe("The full URL, starting with https://."),
  }),
  async run({ url }) {
    const page = await readPage(url);
    return page.text;
  },
});

const saveNoteTool = tool({
  name: "save_note",
  description:
    "Call it when the user asks you to remember, note down, or keep something for later. Saves a short note in WorkBot's database. Do not call it unless they asked you to keep the note.",
  input: z.object({
    text: z.string().min(1).describe("The note to save."),
  }),
  async run({ text }) {
    const note = await saveNote(text);
    return `Saved note ${note.id}.`;
  },
});

function webSearchTool(key: string) {
  return tool({
    name: "web_search",
    description:
      "Call it when the question needs current public information or facts outside company documents. Searches the web and returns titles, URLs, and snippets. Read the best result with read_url before relying on it. Do not use it for company policies.",
    input: z.object({
      query: z.string().min(1).describe("The search query."),
    }),
    async run({ query }) {
      const results = await searchWeb(query, key);
      if (results.length === 0) {
        return `No results found for query ${query}, try broadening the search.`;
      }
      return results
        .map(
          (result, index) =>
            `${index + 1}. ${result.title}\n${result.url}\n${result.snippet}`,
        )
        .join("\n\n");
    },
  });
}

export function tools(): Tool[] {
  const registered: Tool[] = [calculator, readUrl, saveNoteTool];
  const braveKey = getBraveSearchKey();
  if (braveKey) {
    registered.push(webSearchTool(braveKey));
  }
  return registered;
}

export type ToolResult = {
  name: string;
  input: unknown;
  result: string;
  failed: boolean;
};

export async function run(
  registry: readonly Tool[],
  name: string,
  rawInput: unknown,
): Promise<ToolResult> {
  let input: unknown = rawInput;

  try {
    input = decodeInput(rawInput);
    const definition = registry.find((item) => item.name === name);
    if (!definition) {
      const available = registry.map((item) => item.name).join(", ");
      throw new Error(
        available
          ? `Unknown tool "${name}". Choose one of: ${available}.`
          : `Unknown tool "${name}". No tools are available.`,
      );
    }

    const parsed = definition.input.safeParse(input);
    if (!parsed.success) {
      throw new Error(
        `Invalid input for ${name}. ${z.prettifyError(parsed.error)}`,
      );
    }

    const result = await definition.run(parsed.data);
    return { name, input: parsed.data, result, failed: false };
  } catch (error) {
    return {
      name,
      input,
      result: errorMessage(error),
      failed: true,
    };
  }
}

function decodeInput(rawInput: unknown): unknown {
  if (typeof rawInput !== "string") {
    return rawInput;
  }

  try {
    return JSON.parse(rawInput) as unknown;
  } catch {
    throw new Error("Tool arguments must be a complete JSON object.");
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
