// Gigs and rehearsals: loading and helpers used by both the public site and the band area
import { t, tx, html, list, badge, isDate, today } from "./shared.js?v=5";
import { buildIcs, download } from "./ics.js?v=5";

function parse(res, kind, f, errors) {
  if (!res.data) return [];
  if (!Array.isArray(res.data)) { errors.push({ key: "badList", f }); return []; }
  return res.data.filter((e, i) => {
    if (isDate(e?.date)) return true;
    errors.push({ key: "badDate", f, n: i + 1 });
    return false;
  }).map((e) => ({ ...e, kind }));
}
// "repeat: weekly" becomes one event per week: the last 8 and the next 8 from today.
// Dates in "skip" show as cancelled; a separate entry with the same date replaces the regular one
const WEEKS = 8, WEEK = 7 * 864e5;
const day = (s) => Date.parse(`${s}T00:00:00Z`);
function expand(events) {
  const single = new Set(events.filter((e) => e.repeat !== "weekly").map((e) => e.date));
  return events.flatMap((e) => {
    if (e.repeat !== "weekly") return [e];
    const first = day(e.date), next = Math.max(0, Math.ceil((day(today()) - first) / WEEK)), out = [];
    for (let i = Math.max(0, next - WEEKS); i < next + WEEKS; i++) {
      const date = new Date(first + i * WEEK).toISOString().slice(0, 10);
      if (isDate(e.until) && date > e.until) break;
      if (!single.has(date)) out.push({ ...e, id: undefined, date, cancelled: e.cancelled || list(e.skip).includes(date) });
    }
    return out;
  });
}
// sources: [[loaded file, "gig" | "rehearsal", file name], ...]. Problems are added to errors
export function readEvents(sources, errors) {
  const seen = {};
  return sources.flatMap(([res, kind, f]) => expand(parse(res, kind, f, errors)))
    .map((e) => {
      const base = `${e.kind}-${e.id ?? e.date}`;
      seen[base] = (seen[base] ?? 0) + 1;
      const off = e.cancelled === true || e.status === "cancelled";
      return { ...e, off, uid: seen[base] > 1 ? `${base}-${seen[base]}` : base };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? "").localeCompare(b.start ?? ""));
}

export const isGig = (e) => e.kind === "gig";
export const title = (e) => (isGig(e) ? tx(e.venue) || t("gig") : t("rehearsal"));
export const names = (v) => list(v).map((x) => tx(x)).join(", ");
export const GEAR = ["drums", "bass", "guitars", "pa"];
export const gear = (e, k) => { const v = e.backline?.[k]; return v && v !== "unknown" ? (["ours", "venue", "shared"].includes(v) ? t(v) : tx(v)) : ""; };
export const badges = (e) => html`${e.off ? badge("cancelled") : isGig(e) && e.status === "tentative" ? badge("tentative") : ""}${e.sample ? badge("sample") : ""}`;

export const sub = (e) => isGig(e)
  ? [tx(e.city), names(e.bands) && `+ ${names(e.bands)}`].filter(Boolean).join(" ")
  : [tx(e.place), tx(e.focus)].filter(Boolean).join(" · ");
// In the rehearsal list the time is the title, since every row is a rehearsal
export const rowTitle = (e) => (isGig(e) ? title(e) : [e.start, e.end].filter(Boolean).join("–") || title(e));

const pageUrl = () => location.href.split("#")[0];
export const linkTo = (uid) => `${pageUrl()}#${uid}`;

// The public calendar entry holds only what fans may see; the band one has the logistics
export function saveIcs(e, forBand) {
  const T = e.times ?? {}, V = e.travel ?? {};
  const publicStart = T.doors ?? T.show ?? T.set;
  const start = !isGig(e) ? e.start : !forBand ? publicStart
    : V.depart && T.meet ? (V.depart < T.meet ? V.depart : T.meet) : T.meet ?? V.depart ?? T.loadin ?? T.soundcheck ?? publicStart;
  const lines = !isGig(e) ? [["focus", tx(e.focus)], ["note", tx(e.note)]]
    : !forBand ? [["bands", names(e.bands)], ["doors", T.doors], ["show", T.show], ["entry", tx(e.entry)]]
    : [["meet", T.meet], ["depart", V.depart], ["soundcheck", T.soundcheck], ["doors", T.doors], ["show", T.show], ["set", T.set], ["driver", names(V.driver)], ...GEAR.map((k) => [k, gear(e, k)])];
  download(`${e.uid}.ics`, buildIcs({
    uid: e.uid + (forBand ? "-band" : ""), date: e.date, start, end: !isGig(e) ? e.end : forBand ? T.curfew : null, tentative: e.status === "tentative",
    title: `${e.sample ? `[${t("sample")}] ` : ""}Electromagnetic Mantra: ${isGig(e) ? title(e) : t("rehearsal").toLocaleLowerCase()}`,
    location: isGig(e) ? [tx(e.venue), tx(e.city)].filter(Boolean).join(", ") : tx(e.place),
    description: lines.filter(([, v]) => v).map(([k, v]) => `${t(k)}: ${v}`).join("\n"),
    url: linkTo(e.uid),
  }));
}
