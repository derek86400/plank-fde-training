// Tools a model can call. The loop parses input with the schema before run.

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

const calculator = tool({
  name: "calculator",
  description:
    "Evaluates an arithmetic expression exactly. Call it for any calculation, even a simple one, instead of working the numbers out yourself. Supports + - * / % ^ and parentheses.",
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
    "Fetches a public web page and returns its text. Call it when the user shares a link or asks what a page says. Only public http and https pages can be read.",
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
    "Saves a short note for later. Call it when the user asks you to remember, note down, or keep something.",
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
      "Searches the public web and returns titles, URLs, and snippets. Call it for facts that may be recent or that are not in company documents.",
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
