import { expect, test } from "vitest";

import { evaluate } from "@/lib/calculator";

test("honours precedence, parentheses, remainder, and right-associative powers", () => {
  expect(evaluate("2 + 3 * 4")).toBe(14);
  expect(evaluate("(2 + 3) * 4")).toBe(20);
  expect(evaluate("20 / 5 % 3")).toBe(1);
  expect(evaluate("2 ^ 3 ^ 2")).toBe(512);
  expect(evaluate("1234 * 5678")).toBe(7_006_652);
  expect(evaluate("-2 ^ 2")).toBe(-4);
  expect(evaluate("2 ^ -2")).toBe(0.25);
});

test("refuses expressions it cannot tokenise", () => {
  expect(() => evaluate("sqrt(9)")).toThrow(/Cannot parse/);
  expect(() => evaluate("2 ** 4")).toThrow(/Expected a number/);
  expect(() => evaluate("2 +")).toThrow(/Expected a number/);
  expect(() => evaluate("(4 + 3")).toThrow(/parenthesis/);
  expect(() => evaluate("")).toThrow(/empty/);
});

test("refuses a non-finite result such as division by zero", () => {
  expect(() => evaluate("1 / 0")).toThrow(/finite/);
  expect(() => evaluate("1 % 0")).toThrow(/finite/);
});
