import { useEffect, useState } from "react";
import { useStore } from "@/state/store";

export const PANEL_L = 344;
export const PANEL_R = 396;
export const GAP = 12;

/** Pixels of the stage covered by the floating panels; zero on small screens, where panels are pages. */
export function useInsets(): { left: number; right: number; wide: boolean } {
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const m = matchMedia("(min-width: 1024px)");
    const h = () => setWide(m.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);
  const l = useStore((s) => s.panelL);
  const r = useStore((s) => s.panelR);
  return { left: wide && l ? PANEL_L + GAP : 0, right: wide && r ? PANEL_R + GAP : 0, wide };
}
