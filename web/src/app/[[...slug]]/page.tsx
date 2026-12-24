import ClientApp from "./client-app";

// Every page address (/, /login, /dashboard/...) comes here.
// The screens themselves live in src/ui and decide what to show for the address.
export default function Page() {
  return <ClientApp />;
}
