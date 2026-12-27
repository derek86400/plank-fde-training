import { RoutingSlip } from "@/components/routing-slip";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const REPO_URL = "https://github.com/derek86400/plank-fde-training";

const stages = [
  {
    title: "Something arrives",
    body: "An invoice, a support ticket or a request starts the workflow.",
    owner: "Trigger",
    className: "bg-white",
  },
  {
    title: "WorkBot does the legwork",
    body: "It reads, looks things up, compares and drafts, one recorded step at a time.",
    owner: "WorkBot",
    className: "bg-white",
  },
  {
    title: "You decide",
    body: "When a step needs judgment, the run pauses and shows you what it found.",
    owner: "Your team",
    className: "bg-canary",
  },
  {
    title: "WorkBot finishes",
    body: "Once you approve, it carries out the remaining steps and closes the run.",
    owner: "WorkBot",
    className: "bg-white",
  },
];

const teams = [
  {
    name: "Operations",
    job: "Set up a new supplier",
    workbot:
      "Collects the documents, checks for gaps and chases what is missing.",
    person: "Whether to take the supplier on.",
    className: "bg-canary",
  },
  {
    name: "Finance",
    job: "Clear an invoice",
    workbot: "Reads the invoice and matches it to the purchase order.",
    person: "What to do when the amounts disagree.",
    className: "bg-blush",
  },
  {
    name: "Support",
    job: "Answer a refund request",
    workbot: "Finds the order, checks the policy and drafts the reply.",
    person: "Any refund that falls outside the policy.",
    className: "bg-white",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="bg-carbon text-white">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-10 pb-16 sm:px-8 lg:grid-cols-2 lg:pt-16 lg:pb-24">
            <div>
              <h1 className="font-heading max-w-lg text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">
                Workflows that know when to ask a person
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed">
                WorkBot is an AI assistant and workflow engine for operations,
                finance and support teams. It does the routine steps, then waits
                for your sign-off on the ones that matter.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#how-it-works"
                  className={cn(
                    buttonVariants(),
                    "bg-canary text-carbon-ink h-12 px-5 text-base hover:bg-white",
                  )}
                >
                  See how it works
                </a>
                <a
                  href={REPO_URL}
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "h-12 border-white/60 px-5 text-base hover:bg-white/10 hover:text-white",
                  )}
                >
                  View the source
                </a>
              </div>
              <p className="mt-5 text-sm text-white/85">
                WorkBot is in development and not open for sign-ups yet.
              </p>
            </div>
            <RoutingSlip />
          </div>
        </section>

        <section id="how-it-works" className="text-carbon-ink bg-white">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
            <h2 className="font-heading max-w-xl text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">
              Every run follows the same path
            </h2>
            <ol className="border-carbon divide-carbon mt-10 grid divide-y-2 border-2 lg:grid-cols-4 lg:divide-x-2 lg:divide-y-0">
              {stages.map((stage) => (
                <li
                  key={stage.title}
                  className={cn("flex flex-col p-6", stage.className)}
                >
                  <h3 className="font-heading text-xl font-bold">
                    {stage.title}
                  </h3>
                  <p className="mt-2 mb-6 leading-relaxed">{stage.body}</p>
                  <p className="mt-auto text-sm font-medium">{stage.owner}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="teams" className="bg-carbon-ink">
          <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
            <h2 className="font-heading max-w-xl text-3xl leading-tight font-bold tracking-tight text-balance text-white sm:text-4xl">
              Built for teams that live in queues
            </h2>
            <div className="text-carbon-ink mt-10 grid gap-5 lg:grid-cols-3">
              {teams.map((team) => (
                <article
                  key={team.name}
                  className={cn("rounded-sm p-6 sm:p-7", team.className)}
                >
                  <h3 className="font-heading text-2xl font-bold">
                    {team.name}
                  </h3>
                  <p className="mt-1">{team.job}</p>
                  <dl className="border-carbon-ink mt-6 space-y-4 border-t-2 pt-5 leading-relaxed">
                    <div>
                      <dt className="text-sm font-semibold">WorkBot handles</dt>
                      <dd>{team.workbot}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-semibold">You decide</dt>
                      <dd>{team.person}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="bg-canary text-carbon-ink">
        <div className="mx-auto flex w-full max-w-6xl flex-col justify-between gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center">
          <p className="font-heading max-w-md text-xl font-bold text-balance">
            WorkBot is being built in the open, one small release at a time.
          </p>
          <div className="flex gap-6 font-medium">
            <a
              href={REPO_URL}
              className="flex min-h-11 items-center underline underline-offset-4 hover:no-underline"
            >
              Source on GitHub
            </a>
            <a
              href="/api/health"
              className="flex min-h-11 items-center underline underline-offset-4 hover:no-underline"
            >
              System health
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
