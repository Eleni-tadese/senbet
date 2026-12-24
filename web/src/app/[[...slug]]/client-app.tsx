"use client";

import dynamic from "next/dynamic";

// The screens use the browser (saved sign-in, language), so they are loaded
// in the browser only, not on the server.
const App = dynamic(
  async () => {
    await import("@/lib/i18n");
    return import("@/App");
  },
  { ssr: false },
);

export default function ClientApp() {
  return <App />;
}
