import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PolicyMarkdown } from "@/components/policy-markdown";
import { SiteHeader } from "@/components/site-header";
import { formatPolicyDate, getPolicies, getPolicy } from "@/lib/policies";

// Every policy is prerendered at build time. For any other slug, the request
// waits for the full render instead of streaming a fallback shell, so notFound()
// runs before the response starts and the status is a real 404.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return getPolicies().map((policy) => ({ slug: policy.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const policy = getPolicy((await params).slug);
  if (!policy) return {};
  return { title: policy.title, description: policy.summary };
}

export default async function PolicyPage({
  params,
}: PageProps<"/policies/[slug]">) {
  const policy = getPolicy((await params).slug);
  if (!policy) notFound();

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="text-carbon-ink flex-1 bg-white">
        <article className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8 lg:py-16">
          <Link
            href="/policies"
            className="text-carbon text-sm underline-offset-4 hover:underline"
          >
            All policies
          </Link>
          <h1 className="font-heading mt-4 text-4xl leading-tight font-bold tracking-tight">
            {policy.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed">{policy.summary}</p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 border-y py-4 text-sm">
            <div className="flex gap-2">
              <dt>Owner team</dt>
              <dd className="font-semibold">{policy.ownerTeam}</dd>
            </div>
            <div className="flex gap-2">
              <dt>Updated</dt>
              <dd className="font-semibold">
                <time dateTime={policy.updated}>
                  {formatPolicyDate(policy.updated)}
                </time>
              </dd>
            </div>
          </dl>
          <div className="mt-10">
            <PolicyMarkdown source={policy.body} />
          </div>
        </article>
      </main>
    </div>
  );
}
