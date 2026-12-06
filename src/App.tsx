import { useLenis } from "./hooks/useLenis";
import { Experience } from "./Experience";

export function App() {
  useLenis();
  return (
    <>
      <main>
        <Experience />
      </main>
      <div className="paper-overlay" aria-hidden="true" />
    </>
  );
}
