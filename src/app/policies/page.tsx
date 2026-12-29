import type { Metadata } from "next";
import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import { formatPolicyDate, getPolicies } from "@/lib/policies";

export const metadata: Metadata = {
  title: "Policies",
  description: "Company policies, who owns them, and when they last changed.",
};

export default function PoliciesPage() {
  const policies = getPolicies();

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="text-carbon-ink flex-1 bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
          <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight">
            Policies
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed">
            How the company works. Each policy names the team that owns it.
          </p>
          <ul className="mt-8 divide-y border-y">
            {policies.map((policy) => (
              <li key={policy.slug}>
                <Link
                  href={`/policies/${policy.slug}`}
                  className="group flex flex-col gap-2 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8"
                >
                  <div className="max-w-2xl">
                    <h2 className="text-xl font-bold underline-offset-4 group-hover:underline">
                      {policy.title}
                    </h2>
                    <p className="mt-1 leading-relaxed">{policy.summary}</p>
                  </div>
                  <dl className="flex shrink-0 gap-6 text-sm sm:flex-col sm:gap-1 sm:text-right">
                    <div>
                      <dt className="sr-only">Owner team</dt>
                      <dd className="font-semibold">{policy.ownerTeam}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">Updated</dt>
                      <dd>
                        Updated{" "}
                        <time dateTime={policy.updated}>
                          {formatPolicyDate(policy.updated)}
                        </time>
                      </dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
