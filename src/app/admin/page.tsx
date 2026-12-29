import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Overview",
  description: "A summary of requests filed with WorkBot.",
};

export default function AdminOverviewPage() {
  return (
    <h1 className="font-heading text-4xl leading-tight font-bold tracking-tight">
      Overview
    </h1>
  );
}
