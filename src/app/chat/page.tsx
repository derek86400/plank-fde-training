import { ChatWorkspace } from "@/components/chat-workspace";
import { SiteHeader } from "@/components/site-header";

export default function ChatPage() {
  return (
    <div className="flex h-[calc(100dvh-4.25rem)] flex-col overflow-hidden">
      <SiteHeader />
      <main className="flex min-h-0 flex-1 flex-col">
        <ChatWorkspace />
      </main>
    </div>
  );
}
