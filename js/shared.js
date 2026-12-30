import { T } from "./i18n.js?v=5";

/* ───── Language ───── */
export const lang = () => (document.documentElement.lang === "en" ? "en" : "cs");
export const t = (key, vars = {}) =>
  String(T[lang()][key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
// A data text is either one string or {cs, en}; fall back to the other language
export const tx = (v, l = lang()) =>
  v && typeof v === "object" && !Array.isArray(v) ? v[l] ?? v.cs ?? v.en ?? "" : v ?? "";
export function setupLang(render) {
  document.querySelectorAll("[data-lang]").forEach((b) =>
    b.addEventListener("click", () => {
      document.documentElement.lang = b.dataset.lang;
      try { localStorage.setItem("em-lang", b.dataset.lang); } catch {}
      apply();
    }));
  const apply = () => {
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang()));
    document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
    render();
  };
  apply();
}

/* ───── HTML: every ${value} is escaped unless it is itself html`` ───── */
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) =>
  v instanceof Safe ? v.s
  : Array.isArray(v) ? v.map(esc).join("")
  : v == null || v === false ? ""
  : String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const html = (parts, ...vals) => new Safe(parts.reduce((out, p, i) => out + esc(vals[i - 1]) + p));
export const url = (u) => (/^https?:\/\//i.test(u ?? "") ? u : null);
export const extLink = (u, label) => url(u) && html`<a class="btn" href="${u}" target="_blank" rel="noopener">${label}</a>`;

/* ───── Data ───── */
// CORE_SCHEMA keeps dates as plain "2027-01-16" strings
export async function load(name, pick = (d) => d) {
  const f = `${name}.yml`;
  try {
    const res = await fetch(`data/${f}`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { data: pick(jsyaml.load(await res.text(), { schema: jsyaml.CORE_SCHEMA })), errors: [] };
  } catch (e) {
    return { data: null, errors: [{ key: "err", f, line: e.mark ? e.mark.line + 1 : null, why: e.reason || e.message }] };
  }
}
export const errorBox = (errors) => errors.map((e) => html`<p class="error" role="alert">${t(e.key, e)}${
  e.line ? html` (${t("line", { n: e.line })})` : ""}${e.why ? html`: <code>${e.why}</code>` : ""}</p>`);

export const list = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
export const hasSample = (...xs) => xs.flat().some((x) => x?.sample);
export const badge = (key, cls = key) => html`<span class="badge b-${cls}">${t(key)}</span>`;

/* ───── Dates (all event times are Prague time) ───── */
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(utc(s)) && new Date(utc(s)).toISOString().startsWith(s);
const utc = (s) => Date.parse(`${s}T00:00:00Z`);
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const fmt = (s, opts) => new Intl.DateTimeFormat(lang() === "cs" ? "cs-CZ" : "en-GB", { timeZone: "UTC", ...opts }).format(utc(s));
export const dayMonth = (s) => { const [, m, d] = s.split("-").map(Number); return `${d}. ${m}.`; };
export function countdown(s) {
  const n = Math.round((utc(s) - utc(today())) / 864e5);
  if (n <= 0) return t("today");
  if (n === 1) return t("tomorrow");
  const forms = T[lang()].days;
  return (forms[new Intl.PluralRules(lang()).select(n)] ?? forms.other).replace("{n}", n);
}

/* ───── Songs ───── */
export const secs = (v) => { const m = /^(\d+):(\d{2})$/.exec(v ?? ""); return m ? m[1] * 60 + +m[2] : null; };
export const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;

/* ───── Copy ───── */
export async function copy(btn, text) {
  let key = "copied";
  try { await navigator.clipboard.writeText(text); } catch { key = "copyFail"; }
  const old = btn.dataset.label ?? (btn.dataset.label = btn.textContent);
  btn.textContent = t(key);
  clearTimeout(btn._t);
  btn._t = setTimeout(() => { btn.textContent = old; delete btn.dataset.label; }, 1800);
}
