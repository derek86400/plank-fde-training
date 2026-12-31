import { Chat } from "@/components/chat";
import { SiteHeader } from "@/components/site-header";

export default function ChatPage() {
  return (
    <div className="flex h-[calc(100dvh-4.25rem)] flex-col overflow-hidden">
      <SiteHeader />
      <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        <Chat id="chat-1" />
      </main>
    </div>
  );
}
