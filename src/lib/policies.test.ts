import { expect, test } from "vitest";

import {
  formatPolicyDate,
  getPolicies,
  getPolicy,
  InvalidPolicyError,
  parsePolicy,
} from "@/lib/policies";

const valid = `---
title: Expenses
slug: expenses
ownerTeam: Finance
summary: What you can claim.
updated: 2026-11-18
---

## Body
`;

test("every policy file in content/policies is valid", () => {
  const policies = getPolicies();

  expect(policies).toHaveLength(10);
  expect(new Set(policies.map((p) => p.slug)).size).toBe(10);
  expect(getPolicy("refunds")?.ownerTeam).toBe("Support");
  expect(getPolicy("expenses")?.ownerTeam).toBe("Finance");
  expect(getPolicy("travel")?.title).toBe("Travel");
  expect(getPolicy("learning")?.ownerTeam).toBe("People");
  expect(getPolicy("no-such-policy")).toBeUndefined();
});

test("parsePolicy keeps the updated date as YYYY-MM-DD", () => {
  const policy = parsePolicy("expenses.md", valid);

  expect(policy.updated).toBe("2026-11-18");
  expect(policy.body).toBe("## Body");
});

test("parsePolicy names the file and the missing field", () => {
  const source = valid.replace("ownerTeam: Finance\n", "");

  expect(() => parsePolicy("expenses.md", source)).toThrow(InvalidPolicyError);
  expect(() => parsePolicy("expenses.md", source)).toThrow(
    /content\/policies\/expenses\.md[\s\S]*ownerTeam/,
  );
});

test("parsePolicy rejects a bad date, unknown fields, and a mismatched slug", () => {
  expect(() =>
    parsePolicy("expenses.md", valid.replace("2026-11-18", "last week")),
  ).toThrow(/updated/);
  expect(() =>
    parsePolicy("expenses.md", valid.replace("title:", "owner: x\ntitle:")),
  ).toThrow(/owner/);
  expect(() => parsePolicy("travel.md", valid)).toThrow(
    /must match the file name "travel"/,
  );
});

test("parsePolicy rejects a file without front matter or body", () => {
  expect(() => parsePolicy("expenses.md", "# Just text")).toThrow(
    InvalidPolicyError,
  );
  expect(() =>
    parsePolicy("expenses.md", valid.replace("## Body", "")),
  ).toThrow(/no body/);
});

test("formatPolicyDate does not shift with the time zone", () => {
  expect(formatPolicyDate("2026-11-18")).toBe("Nov 18, 2026");
});
