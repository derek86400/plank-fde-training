import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

import { CodeBlock } from "@/components/code-block";

const components: Components = {
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
};

export function Markdown({ source }: { source: string }) {
  return (
    <div className="text-sm leading-relaxed [&_p]:mt-3 [&_p:first-child]:mt-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={components}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
