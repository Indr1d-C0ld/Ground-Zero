import { useEffect } from "react";

const BASE = "Ground Zero";

/** Tab title while a section is open. */
export function useTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : BASE;
    return () => {
      document.title = BASE;
    };
  }, [title]);
}
