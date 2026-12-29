import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import {
  PriorityBadge,
  StatusBadge,
  TeamBadge,
} from "@/components/request-badges";

test("TeamBadge capitalises the team name", () => {
  expect(renderToStaticMarkup(<TeamBadge team="finance" />)).toContain(
    ">Finance<",
  );
});

test("PriorityBadge marks high priority as destructive", () => {
  const high = renderToStaticMarkup(<PriorityBadge priority="high" />);
  const low = renderToStaticMarkup(<PriorityBadge priority="low" />);

  expect(high).toContain(">High<");
  expect(high).toContain("text-destructive");
  expect(low).toContain(">Low<");
  expect(low).not.toContain("text-destructive");
});

test("StatusBadge shows the status label", () => {
  expect(renderToStaticMarkup(<StatusBadge status="in_progress" />)).toContain(
    ">In Progress<",
  );
});
