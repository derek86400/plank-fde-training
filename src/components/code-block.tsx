"use client";

import { useRef, useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CodeBlock({
  children,
  className,
  ...props
}: ComponentProps<"pre">) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = preRef.current?.textContent ?? "";
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  return (
    <div className="relative mt-3">
      <Button
        type="button"
        variant="outline"
        size="xs"
        className="absolute top-2 right-2"
        onClick={copy}
      >
        {copied ? "Copied" : "Copy"}
      </Button>
      <pre
        ref={preRef}
        className={cn(
          "bg-muted overflow-x-auto rounded-lg p-4 pr-16 font-mono text-sm",
          className,
        )}
        {...props}
      >
        {children}
      </pre>
    </div>
  );
}
