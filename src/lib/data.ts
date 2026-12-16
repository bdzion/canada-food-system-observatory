/* Loads the processed JSON release from this site (same origin). Nothing here
 * calls a provider directly except live.ts, which says so on screen. */
import { useEffect, useState } from "react";
import { SCHEMA, type Manifest } from "./types";

export const DATA = `${import.meta.env.BASE_URL}data/`;
const cache = new Map<string, Promise<any>>();

export function load<T = any>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(path, fetch(DATA + path, { cache: "no-cache" }).then(async (r) => {
      if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
      const raw = await r.arrayBuffer();
      const historic = /^(archive|briefs)\/(?!index\.json)/.test(path);
      const man = path === "manifest.json" || path === "../world-paths.json" || historic ? null : await load<Manifest>("manifest.json");
      if (man) {
        const meta = man.files[path];
        const mismatch = () => new Error("The release changed. Reload to see matching figures.");
        if (!meta || meta.bytes !== raw.byteLength) throw mismatch();
        if (globalThis.crypto?.subtle) {
          const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", raw));
          if (Array.from(digest, b => b.toString(16).padStart(2, "0")).join("") !== meta.sha256) throw mismatch();
        }
      }
      const j = JSON.parse(new TextDecoder().decode(raw));
      if (man && j?.release_id && j.release_id !== man.release_id) throw new Error("Release mismatch. Reload this page.");
      if (j && typeof j === "object" && "schema_version" in j && j.schema_version !== SCHEMA)
        throw new Error(`${path} uses data schema ${j.schema_version}; this page expects ${SCHEMA}. Reload the page.`);
      return j;
    }).catch((e) => { cache.delete(path); throw e; }));
  }
  return cache.get(path)!;
}

export function useData<T = any>(path: string | null): { data: T | null; error: string | null } {
  const [state, set] = useState<{ data: T | null; error: string | null; path: string | null }>({ path, data: null, error: null });
  useEffect(() => {
    if (!path) return;
    let live = true;
    set({ path, data: null, error: null });
    load<T>(path).then((d) => live && set({ path, data: d, error: null }), (e) => live && set({ path, data: null, error: String(e.message || e) }));
    return () => { live = false; };
  }, [path]);
  return state.path === path && path ? state : { data: null, error: null };
}
