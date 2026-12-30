// A research chain: plan sources, read them, extract facts, then write a cited answer.
// The small model plans up to 3 policies and 3 web searches. Those policies and,
// with a Brave key, the top result of each search are read next. The large model
// extracts the relevant facts from each source, then writes the answer with a
// numbered citation after every fact and a source list at the end.

import * as z from "zod";

import { getBraveSearchKey } from "@/lib/config";
import { getPolicies, getPolicy } from "@/lib/policies";
import {
  defaultModel,
  type Message,
  type Provider,
  type Usage,
} from "@/lib/providers";
import { readPage, searchWeb } from "@/lib/web";

const PLAN_MAX_TOKENS = 512;
const EXTRACT_MAX_TOKENS = 1024;
const WRITE_MAX_TOKENS = 2048;

const planSchema = z.object({
  policies: z.array(z.string().trim().min(1)).max(3),
  searches: z.array(z.string().trim().min(1)).max(3),
});

export type ResearchPlan = z.infer<typeof planSchema>;

export type ResearchSource = {
  number: number;
  kind: "policy" | "web";
  title: string;
  location: string;
  text: string;
};

export type ResearchNote = {
  number: number;
  title: string;
  location: string;
  bullets: string;
};

export type ResearchEvents = {
  step(message: string): void;
  text(delta: string): void;
  spend(model: string, usage: Usage): void;
};

export async function research(
  question: string,
  provider: Provider,
  on: ResearchEvents,
): Promise<string> {
  on.step("Planning sources");
  const plan = await planResearch(question, provider, on);
  on.step("Reading sources");
  const sources = await readSources(plan);
  on.step("Extracting facts");
  const notes = await extractNotes(question, sources, provider, on);
  on.step("Writing the answer");
  return writeAnswer(question, notes, provider, on);
}

async function writeAnswer(
  question: string,
  notes: ResearchNote[],
  provider: Provider,
  on: ResearchEvents,
): Promise<string> {
  if (notes.length === 0) {
    const answer =
      "No sources were found for that question, so I cannot cite an answer.";
    on.text(answer);
    return answer;
  }

  const model = defaultModel(provider.models).id;
  return ask(
    provider,
    model,
    writeSystemPrompt(),
    [{ role: "user", content: writeUserPrompt(question, notes) }],
    on,
    WRITE_MAX_TOKENS,
    true,
  );
}

async function extractNotes(
  question: string,
  sources: ResearchSource[],
  provider: Provider,
  on: ResearchEvents,
): Promise<ResearchNote[]> {
  const model = defaultModel(provider.models).id;
  return Promise.all(
    sources.map(async (source) => {
      const bullets = await ask(
        provider,
        model,
        extractSystemPrompt(),
        [
          {
            role: "user",
            content: extractUserPrompt(question, source),
          },
        ],
        on,
        EXTRACT_MAX_TOKENS,
      );
      return {
        number: source.number,
        title: source.title,
        location: source.location,
        bullets: bullets.trim(),
      };
    }),
  );
}

async function readSources(plan: ResearchPlan): Promise<ResearchSource[]> {
  const sources: Omit<ResearchSource, "number">[] = [];

  for (const slug of plan.policies) {
    const policy = getPolicy(slug);
    if (!policy) {
      continue;
    }
    sources.push({
      kind: "policy",
      title: policy.title,
      location: `/policies/${policy.slug}`,
      text: policy.body,
    });
  }

  const braveKey = getBraveSearchKey();
  if (braveKey) {
    const pages = await Promise.all(
      plan.searches.map((query) => readTopSearchResult(query, braveKey)),
    );
    for (const page of pages) {
      if (page) {
        sources.push(page);
      }
    }
  }

  return sources.map((source, index) => ({
    ...source,
    number: index + 1,
  }));
}

async function readTopSearchResult(
  query: string,
  key: string,
): Promise<Omit<ResearchSource, "number"> | undefined> {
  const results = await searchWeb(query, key);
  const top = results[0];
  if (!top) {
    return undefined;
  }

  let text = top.snippet;
  try {
    const page = await readPage(top.url);
    text = page.text;
  } catch {
    // A page that fails to load still contributes its search snippet.
  }

  return {
    kind: "web",
    title: top.title,
    location: top.url,
    text,
  };
}

async function planResearch(
  question: string,
  provider: Provider,
  on: ResearchEvents,
): Promise<ResearchPlan> {
  const model = smallModel(provider);
  const system = planSystemPrompt();
  const first = await ask(
    provider,
    model,
    system,
    [{ role: "user", content: question }],
    on,
    PLAN_MAX_TOKENS,
  );
  const parsed = parsePlan(first);
  if (parsed.success) {
    return parsed.plan;
  }

  const retry = await ask(
    provider,
    model,
    system,
    [
      { role: "user", content: question },
      { role: "assistant", content: first },
      {
        role: "user",
        content: [
          "The previous reply was not a valid plan.",
          parsed.error,
          "Reply with JSON only, using known policy slugs.",
        ].join("\n"),
      },
    ],
    on,
    PLAN_MAX_TOKENS,
  );
  const retried = parsePlan(retry);
  if (retried.success) {
    return retried.plan;
  }

  throw new Error(
    `The research plan was not valid JSON.\n${retry || first}\n${retried.error}`,
  );
}

async function ask(
  provider: Provider,
  model: string,
  system: string,
  messages: Message[],
  on: ResearchEvents,
  maxTokens: number,
  streamText = false,
): Promise<string> {
  const chunks: string[] = [];
  const usage = await provider.stream(
    {
      model,
      system,
      messages,
      maxTokens,
    },
    {
      text(delta) {
        chunks.push(delta);
        if (streamText) {
          on.text(delta);
        }
      },
      tool() {},
    },
  );
  on.spend(model, usage);
  return chunks.join("");
}

function parsePlan(
  text: string,
): { success: true; plan: ResearchPlan } | { success: false; error: string } {
  let value: unknown;
  try {
    value = JSON.parse(jsonPayload(text)) as unknown;
  } catch {
    return { success: false, error: "The reply was not JSON." };
  }

  const parsed = planSchema.safeParse(value);
  if (!parsed.success) {
    return { success: false, error: z.prettifyError(parsed.error) };
  }

  const known = new Set(getPolicies().map((policy) => policy.slug));
  const unknown = parsed.data.policies.filter((slug) => !known.has(slug));
  if (unknown.length > 0) {
    return {
      success: false,
      error: `Unknown policy slug${unknown.length === 1 ? "" : "s"}: ${unknown.join(", ")}.`,
    };
  }

  return {
    success: true,
    plan: {
      policies: unique(parsed.data.policies).slice(0, 3),
      searches: unique(parsed.data.searches).slice(0, 3),
    },
  };
}

function jsonPayload(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

function planSystemPrompt(): string {
  const catalog = getPolicies()
    .map((policy) => `- ${policy.slug}: ${policy.title}. ${policy.summary}`)
    .join("\n");

  return [
    "You plan sources for a company research answer.",
    "Reply with JSON only, no markdown, in this shape:",
    '{"policies":["slug"],"searches":["query"]}',
    "Pick up to 3 policies by slug from the list below.",
    "Pick up to 3 web searches only when the question needs public facts outside those policies.",
    "Use an empty array when a kind of source is not needed.",
    "",
    "Company policies:",
    catalog,
  ].join("\n");
}

function extractSystemPrompt(): string {
  return [
    "You extract facts from one source for a research answer.",
    "Reply with bullet points only.",
    "Include only facts that appear in the source and help answer the question.",
    "Keep each bullet short and specific, including limits, amounts, and deadlines when the source states them.",
    "If the source has nothing relevant, reply with a single bullet that says so.",
  ].join("\n");
}

function writeSystemPrompt(): string {
  return [
    "You write a research answer from numbered notes.",
    "Use only facts that appear in the notes.",
    "Put a numbered citation after every fact, matching the note it came from, such as [1].",
    "If two notes support the same fact, cite both.",
    "End with a source list that repeats each number, title, and location.",
    "Do not invent sources or citation numbers.",
    "Be brief and plain.",
  ].join("\n");
}

function writeUserPrompt(question: string, notes: ResearchNote[]): string {
  const body = notes
    .map((note) =>
      [`[${note.number}] ${note.title}`, note.location, note.bullets].join(
        "\n",
      ),
    )
    .join("\n\n");

  return [`Question: ${question}`, "", "Notes:", body].join("\n");
}

function extractUserPrompt(question: string, source: ResearchSource): string {
  return [
    `Question: ${question}`,
    `Source [${source.number}]: ${source.title}`,
    `Location: ${source.location}`,
    "",
    source.text,
  ].join("\n");
}

function smallModel(provider: Provider): string {
  const ranked = [...provider.models].sort(
    (left, right) =>
      left.pricePerMillion.input - right.pricePerMillion.input ||
      left.pricePerMillion.output - right.pricePerMillion.output,
  );
  const model = ranked[0];
  if (!model) {
    throw new Error("A provider needs at least one model");
  }
  return model.id;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
