import { lazy, type ComponentType } from "react";

/**
 * A route page loaded on demand (keeps it out of the first download of the home page).
 * `preload()` fetches it ahead of time; once loaded it renders straight away, so a page
 * opened directly (main.tsx preloads it before the first render) never flashes blank.
 * If a chunk fails to load (usually a stale tab after a new deploy) the page reloads once.
 */
export function lazyPage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let Loaded: ComponentType<P> | null = null;
  let pending: Promise<ComponentType<P>> | null = null;

  const preload = () =>
    (pending ??= load().then(
      (m) => (Loaded = m.default),
      (err) => {
        pending = null;
        let reloaded = true;
        try {
          const key = `reloaded:${location.pathname}`;
          reloaded = sessionStorage.getItem(key) === "1";
          if (!reloaded) sessionStorage.setItem(key, "1");
        } catch { /* storage blocked: do not loop */ }
        if (!reloaded) {
          location.reload();
          return new Promise<never>(() => {});
        }
        throw err;
      },
    ));

  const Lazy = lazy(() => preload().then((C) => ({ default: C }))) as unknown as ComponentType<P>;
  const Page = (props: P) => {
    const C = Loaded as ComponentType<P> | null;
    return C ? <C {...props} /> : <Lazy {...props} />;
  };
  Page.preload = preload;
  return Page;
}
