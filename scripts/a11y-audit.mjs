// Accessibility audit with axe-core in headless Chrome.
// Usage: npx vite build && npx vite preview --port 4173 &  then  node scripts/a11y-audit.mjs [baseUrl] [--json out.json]
import fs from "node:fs";
import { chromium } from "playwright-core";
import { AxeBuilder } from "@axe-core/playwright";

const args = process.argv.slice(2);
const base = (args.find((a) => a.startsWith("http")) || "http://localhost:4173").replace(/\/$/, "");
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
const PAGES = ["/", "/servicios", "/club", "/reservar", "/tienda", "/salon-de-belleza-anasco/", "/beauty-salon-anasco-pr/"];
const SIZES = [[390, 844], [1440, 900]];

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const report = [];
for (const [w, h] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  for (const p of PAGES) {
    const page = await ctx.newPage();
    await page.goto(base + p, { waitUntil: "load", timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(800);
    // scroll through so lazy images and one-time reveals are in their final state
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(400);
    const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    const v = res.violations.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.length, targets: x.nodes.slice(0, 6).map((n) => `${n.target.join(" ")} :: ${n.failureSummary?.split("\n").slice(1, 2).join(" ").trim()}`) }));
    // Tap targets under 44x44 on phones (links inside running text are exempt, as in WCAG 2.5.8).
    const small = w > 500 ? [] : await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=radio], [role=tab], [role=checkbox]")) {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        if (!r.width || !r.height || cs.visibility === "hidden" || el.closest("[aria-hidden=true],[inert]")) continue;
        if (el.matches("input[type=checkbox],input[type=radio]") && el.closest("label")) continue;
        const parent = el.parentElement;
        const inline = cs.display === "inline" && parent && /^(P|SPAN|LI|SMALL|TD)$/.test(parent.tagName) && (parent.textContent || "").trim().length > (el.textContent || "").trim().length + 3;
        if (inline) continue;
        if (r.width < 44 || r.height < 44) out.push(`${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
      return out;
    });
    report.push({ page: p, size: `${w}x${h}`, count: v.length, nodes: v.reduce((a, b) => a + b.nodes, 0), violations: v, smallTargets: small });
    console.log(`${`${w}x${h}`.padEnd(9)} ${p.padEnd(30)} rules=${v.length} nodes=${v.reduce((a, b) => a + b.nodes, 0)} ${v.map((x) => `${x.id}(${x.nodes})`).join(" ")}${small.length ? ` small-targets=${small.length}` : ""}`);
    await page.close();
  }
  await ctx.close();
}
await browser.close();
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(report, null, 2));
