// Minimal types for the one react-dom entry the deck uses (avoids adding @types/react-dom).
declare module "react-dom/client" {
  import type { ReactNode } from "react";
  export function createRoot(container: Element): { render(children: ReactNode): void; unmount(): void };
}
