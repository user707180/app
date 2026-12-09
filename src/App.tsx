export default function App({ apiBaseUrl }: { apiBaseUrl: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-2xl font-semibold">Frontend is deployed</h1>
      <p className="text-sm text-neutral-500">API: {apiBaseUrl}</p>
    </main>
  );
}
