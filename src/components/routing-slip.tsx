import { Check, Clock, Pause } from "lucide-react";

import { cn } from "@/lib/utils";

const steps = [
  {
    name: "Read the invoice",
    owner: "WorkBot",
    result: "$4,280.00",
    state: "done",
  },
  {
    name: "Match it to the purchase order",
    owner: "WorkBot",
    result: "$180.00 over",
    state: "done",
  },
  {
    name: "Approve the difference",
    owner: "Finance lead",
    result: "Your call",
    state: "waiting",
  },
  {
    name: "Schedule the payment",
    owner: "WorkBot",
    result: "After approval",
    state: "next",
  },
] as const;

const icons = { done: Check, waiting: Pause, next: Clock };

/** The hero picture: one example run, drawn as a carbon-copy routing slip. */
export function RoutingSlip() {
  return (
    <figure className="w-full max-w-xl">
      <div className="relative mr-4 mb-4 sm:mr-6 sm:mb-6">
        <div
          aria-hidden
          className="bg-blush absolute inset-0 translate-x-4 translate-y-4 rounded-sm sm:translate-x-6 sm:translate-y-6"
        />
        <div
          aria-hidden
          className="bg-canary absolute inset-0 translate-x-2 translate-y-2 rounded-sm sm:translate-x-3 sm:translate-y-3"
        />
        <div className="text-carbon-ink relative rounded-sm bg-white p-5 sm:p-7">
          <div className="border-carbon flex items-start justify-between gap-4 border-b-2 pb-4">
            <div>
              <p className="font-heading text-xl font-bold sm:text-2xl">
                Invoice approval
              </p>
              <p className="mt-1 text-sm">
                Paper supplier, purchase order for $4,100.00
              </p>
            </div>
            <p className="border-stamp text-stamp font-heading shrink-0 -rotate-6 rounded-sm border-2 px-2.5 py-1 text-center text-sm leading-tight font-bold">
              Waiting for
              <br />
              sign-off
            </p>
          </div>
          <ol className="divide-carbon/25 divide-y">
            {steps.map((step) => {
              const Icon = icons[step.state];
              return (
                <li
                  key={step.name}
                  className={cn(
                    "flex items-center gap-3 py-3.5",
                    step.state === "waiting" &&
                      "bg-canary -mx-5 px-5 sm:-mx-7 sm:px-7",
                  )}
                >
                  <span
                    className={cn(
                      "border-carbon flex size-7 shrink-0 items-center justify-center rounded-sm border-2",
                      step.state === "done"
                        ? "bg-carbon text-white"
                        : "text-carbon bg-white",
                    )}
                  >
                    <Icon aria-hidden className="size-4" strokeWidth={2.5} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug font-medium">{step.name}</p>
                    <p className="text-sm">{step.owner}</p>
                  </div>
                  <p className="shrink-0 text-right text-sm font-medium tabular-nums">
                    {step.result}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <figcaption className="pt-4 text-sm text-white/85">
        An example run with sample figures.
      </figcaption>
    </figure>
  );
}
