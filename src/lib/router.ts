/* Minimal hash router: GitHub Pages serves one file, so routes live after "#". */
import { useEffect, useState } from "react";

export function parse(): { path: string[]; query: URLSearchParams } {
  const h = location.hash.replace(/^#\/?/, "");
  const [p, q] = h.split("?");
  return { path: p.split("/").filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } }), query: new URLSearchParams(q || "") };
}
export function useRoute() {
  const [r, set] = useState(parse());
  useEffect(() => {
    const on = () => set(parse());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return r;
}
export const href = (p: string) => "#" + (p.startsWith("/") ? p : "/" + p);
