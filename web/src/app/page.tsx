// The home page. For now it only shows the name, so we can see the app runs.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="text-4xl font-semibold">ሰንበት ትምህርት ቤት</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        Senbet Timhirt Bet management system
      </p>
    </main>
  );
}
