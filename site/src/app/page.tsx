const capabilities = [
  {
    title: "File a request",
    body: "Operations, finance, and support teams can open a request with a title, details, team, and priority.",
  },
  {
    title: "Track the work",
    body: "Each request has a status. People can filter the list and move a request from open to in progress to done.",
  },
  {
    title: "Follow company policy",
    body: "Published policies name the owner team and the rules for leave, expenses, travel, and other everyday work.",
  },
] as const;

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center px-5 py-4 sm:px-8">
          <p className="text-lg font-semibold tracking-tight">WorkBot</p>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-16 sm:px-8">
        <h1 className="max-w-3xl text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          WorkBot is an AI assistant and workflow engine for operations,
          finance, and support teams.
        </h1>
        <ul className="mt-12 grid gap-6 sm:grid-cols-3">
          {capabilities.map((capability) => (
            <li
              key={capability.title}
              className="rounded-2xl border border-zinc-200 bg-white p-6"
            >
              <h2 className="text-lg font-semibold">{capability.title}</h2>
              <p className="mt-3 leading-relaxed text-zinc-600">
                {capability.body}
              </p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
