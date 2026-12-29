// The only module that reads policy files. Pages import policies from here.

import fs from "node:fs";
import path from "node:path";

import matter from "gray-matter";
import { z } from "zod";

// YAML turns an unquoted 2026-11-18 into a Date, so accept both forms and keep
// the plain YYYY-MM-DD string.
const isoDate = z.preprocess(
  (value) =>
    value instanceof Date && !Number.isNaN(value.getTime())
      ? value.toISOString().slice(0, 10)
      : value,
  z.iso.date({ error: "must be a date in YYYY-MM-DD form" }),
);

export const policyFrontMatterSchema = z.strictObject({
  title: z.string().trim().min(1),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be lowercase kebab-case"),
  ownerTeam: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  updated: isoDate,
});

export type PolicyFrontMatter = z.infer<typeof policyFrontMatterSchema>;

export interface Policy extends PolicyFrontMatter {
  body: string;
}

export class InvalidPolicyError extends Error {
  constructor(fileName: string, problem: string) {
    super(`Invalid policy file content/policies/${fileName}:\n${problem}`);
    this.name = "InvalidPolicyError";
  }
}

// Parses one policy file. Throws InvalidPolicyError naming the file and every problem.
export function parsePolicy(fileName: string, source: string): Policy {
  let parsed: matter.GrayMatterFile<string>;
  try {
    // Pass an empty options object so gray-matter skips its cache of past inputs.
    parsed = matter(source, {});
  } catch (error) {
    throw new InvalidPolicyError(
      fileName,
      `front matter is not valid YAML: ${(error as Error).message}`,
    );
  }

  const result = policyFrontMatterSchema.safeParse(parsed.data);
  if (!result.success) {
    throw new InvalidPolicyError(fileName, z.prettifyError(result.error));
  }

  const expectedSlug = path.basename(fileName, ".md");
  if (result.data.slug !== expectedSlug) {
    throw new InvalidPolicyError(
      fileName,
      `slug "${result.data.slug}" must match the file name "${expectedSlug}"`,
    );
  }

  const body = parsed.content.trim();
  if (!body) {
    throw new InvalidPolicyError(fileName, "the policy has no body");
  }

  return { ...result.data, body };
}

// Reads and validates every policy, sorted by title. The paths stay statically
// scoped to content/policies so the build traces only that folder.
function loadPolicies(): Policy[] {
  return fs
    .readdirSync(path.join(process.cwd(), "content", "policies"))
    .filter((name) => name.endsWith(".md"))
    .map((name) =>
      parsePolicy(
        name,
        fs.readFileSync(
          path.join(process.cwd(), "content", "policies", name),
          "utf8",
        ),
      ),
    )
    .sort((a, b) => a.title.localeCompare(b.title));
}

// The files ship with the build and never change at runtime, so read them once.
const policies = loadPolicies();

export function getPolicies(): Policy[] {
  return policies;
}

export function getPolicy(slug: string): Policy | undefined {
  return policies.find((policy) => policy.slug === slug);
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

// "2026-11-18" -> "Nov 18, 2026", the same on every server.
export function formatPolicyDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}
