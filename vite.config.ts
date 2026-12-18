import { defineConfig, type Plugin, type Rollup } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// Page chunks by path (mirrors ROUTE_PAGES in src/App.tsx). Paths are matched without a trailing slash.
const ROUTE_CHUNKS: Record<string, string> = {
  "/tienda": "Shop", "/servicios": "Servicios", "/club": "Club", "/reservar": "Reservar",
  "/privacidad": "Legal", "/cookies": "Legal", "/terminos": "Legal", "/accesibilidad": "Legal",
  "/admin": "Admin", "/sello": "Sello", "/reset-password": "ResetPassword", "/t/": "Card",
};
// Fonts the first screen of every React page draws with (Hanken: body and buttons; Fraunces: headings).
// The italic (79 KB, only the <em> accents) is left to load on demand: preloading it too measured
// slower first render (Lighthouse LCP +0.4–0.7 s on /servicios and /reservar).
const PRELOAD_FONTS = [/^hanken-grotesk-latin-wght-normal-/, /^fraunces-latin-soft-normal-/];
// Images the first screen shows but that only appear once JS renders, so the browser hears about
// them early: the logo (every page's navbar) and the home hero portrait. (Preloading the first
// photo on /servicios measured slower, so it is not here.)
const ROUTE_IMAGES: Record<string, RegExp[]> = { "*": [/^logo-real-640w-/], "/": [/^windy-02-/] };

/**
 * Build only. index.html is the same file for every path, so a small inline script adds the
 * hints that fit the path being opened: the page's own JS chunks (modulepreload) so they
 * download alongside the main bundle instead of after it, and the images its first screen shows.
 * Font preloads are plain tags (every page uses them).
 */
function preloadHints(): Plugin {
  return {
    name: "pigmentarius-preload-hints",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return;
        const files = Object.values(bundle);
        const url = (f: string) => `/${f}`;
        const chunks = files.filter((f): f is Rollup.OutputChunk => f.type === "chunk");
        const assets = files.filter((f) => f.type === "asset").map((f) => f.fileName);
        const entry = chunks.find((c) => c.isEntry);
        const inEntry = new Set<string>();
        const walk = (name: string, into: Set<string>) => {
          if (into.has(name)) return;
          into.add(name);
          const c = bundle[name];
          if (c && c.type === "chunk") c.imports.forEach((i) => walk(i, into));
        };
        if (entry) walk(entry.fileName, inEntry);

        const js: Record<string, string[]> = {};
        for (const [route, page] of Object.entries(ROUTE_CHUNKS)) {
          const chunk = chunks.find((c) => c.facadeModuleId?.replace(/\\/g, "/").endsWith(`/src/pages/${page}.tsx`));
          if (!chunk) continue;
          const deps = new Set<string>();
          walk(chunk.fileName, deps);
          js[route] = [...deps].filter((d) => !inEntry.has(d)).map(url);
        }

        const img: Record<string, string[]> = {};
        for (const [route, list] of Object.entries(ROUTE_IMAGES))
          img[route] = list.map((re) => assets.find((a) => re.test(path.basename(a)))).filter(Boolean).map((f) => url(f!));

        const script = `(function(){var j=${JSON.stringify(js)},m=${JSON.stringify(img)},p=location.pathname.replace(/\\/+$/,"")||"/",d=document;` +
          `function l(a){var e=d.createElement("link");for(var k in a)if(a[k])e.setAttribute(k,a[k]);d.head.appendChild(e)}` +
          `(j[p]||(p.indexOf("/t/")===0?j["/t/"]:[])).forEach(function(f){l({rel:"modulepreload",href:f})});` +
          `m["*"].concat(m[p]||[]).forEach(function(f){l({rel:"preload",as:"image",href:f,fetchpriority:"high"})});})();`;

        return [
          ...PRELOAD_FONTS.map((re) => assets.find((a) => re.test(path.basename(a)))).filter(Boolean).map((f) => ({
            tag: "link", injectTo: "head" as const,
            attrs: { rel: "preload", href: url(f!), as: "font", type: "font/woff2", crossorigin: "" },
          })),
          { tag: "script", injectTo: "head" as const, children: script },
        ];
      },
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger(), preloadHints()].filter(Boolean),
  build: {
    // Keep fonts as files (never inlined into the CSS that blocks the first paint).
    assetsInlineLimit: (file: string) => (file.endsWith(".woff2") ? false : undefined),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
