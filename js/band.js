// The band area (band.html): logistics, rehearsals, setlists, songs, email to clubs
import { t, tx, html, extLink, load, errorBox, list, hasSample, badge, isDate, today, fmt, dayMonth, countdown, secs, mmss, copy, setupLang, lang } from "./shared.js?v=5";
import { readEvents, isGig, names, GEAR, gear, badges, sub, rowTitle, linkTo, saveIcs } from "./events.js?v=5";

const $ = (s) => document.querySelector(s);
const [gigsR, rehR, songsR, demoR] = await Promise.all([load("gigs"), load("rehearsals"), load("songs"), load("demo")]);
const errors = [gigsR, rehR, songsR, demoR].flatMap((r) => r.errors);


const all = readEvents([[gigsR, "gig", "gigs.yml"], [rehR, "rehearsal", "rehearsals.yml"]], errors);
const songs = list(songsR.data?.songs), setlists = list(songsR.data?.setlists);
const demo = demoR.data ?? {};
let mailLang = null;

/* ───── Events ───── */
const setOf = (e) => setlists.find((s) => s.id === e.setlist);

function gaps(e) {
  if (!isGig(e) || e.off || e.date < today()) return [];
  const T = e.times ?? {}, V = e.travel ?? {};
  return [["meet", T.meet], ["soundcheck", T.soundcheck], ["set", T.set], ["how", V.how], ["driver", V.driver],
    ...GEAR.map((k) => [k, gear(e, k)]), ["lineup", names(e.lineup)], ["setlist", e.setlist]]
    .filter(([, v]) => !v).map(([k]) => k);
}
// Rows: [label, value, ask]. Empty rows vanish unless ask is true
function group(name, rows, extra = "") {
  const shown = rows.filter(([, v, ask]) => v || ask);
  if (!shown.length && !extra) return "";
  return html`<section class="group"><h4>${t(name)}</h4><dl>${shown.map(([k, v]) =>
    html`<div><dt>${t(k)}</dt><dd>${v || html`<span class="todo">${t("todo")}</span>`}</dd></div>`)}</dl>${extra}</section>`;
}
function body(e) {
  const ask = isGig(e) && !e.off && e.date >= today();
  const T = e.times ?? {}, V = e.travel ?? {}, s = setOf(e);
  const inner = isGig(e) ? html`<div class="groups">
    ${group("times", [["meet", T.meet, ask], ["depart", V.depart], ["loadin", T.loadin], ["soundcheck", T.soundcheck, ask], ["doors", T.doors], ["show", T.show],
      ["set", T.set && `${T.set}${T.length ? ` (${T.length} ${t("min")})` : ""}`, ask], ["curfew", T.curfew]])}
    ${group("travel", [["how", tx(V.how), ask], ["driver", names(V.driver), ask], ["riders", names(V.riders)], ["from", tx(V.from)]])}
    ${group("backline", GEAR.map((k) => [k, gear(e, k), ask]), e.backline?.note && html`<p>${tx(e.backline.note)}</p>`)}
    ${group("other", [["lineup", names(e.lineup), ask], ["setlist", s ? html`<a href="#set-${s.id}">${tx(s.name)}</a>` : e.setlist, ask],
      ["event", tx(e.event)], ["entry", tx(e.entry)], ["merch", tx(e.merch)], ["food", tx(e.food)], ["sleep", tx(e.sleep)], ["note", tx(e.notes)]])}
  </div>` : html`<div class="groups">${group("rehearsal", [["place", tx(e.place)], ["focus", tx(e.focus)], ["note", tx(e.note)]])}</div>`;
  return html`${inner}<div class="actions">${extLink(e.fb, t("fb"))}${extLink(e.map, t("map"))}${extLink(e.tickets, t("tickets"))}
    ${e.off ? "" : html`<button class="btn" data-ics="${e.uid}">${t("ics")}</button>`}<button class="btn" data-copylink="${e.uid}">${t("link")}</button></div>`;
}
function row(e) {
  const g = gaps(e).length;
  return html`<details class="ev k-${e.kind}${e.off ? " off" : ""}" id="${e.uid}"><summary>
    <time datetime="${e.date}"><b>${dayMonth(e.date)}</b><span>${fmt(e.date, { weekday: "short" })}</span></time>
    <span class="ev-main"><span class="ev-title">${rowTitle(e)}</span><span class="ev-sub">${sub(e)}${!e.off && e.date >= today() ? html` <span class="when">(${countdown(e.date)})</span>` : ""}</span></span>
    <span class="ev-tags">${badges(e)}${g ? html`<span class="badge b-gaps">${t("todo")}: ${g}</span>` : ""}</span>
  </summary><div class="ev-body">${body(e)}</div></details>`;
}
function timeline(kind) {
  const now = today(), mine = all.filter((e) => e.kind === kind);
  const coming = mine.filter((e) => e.date >= now), past = mine.filter((e) => e.date < now).reverse();
  return html`<div class="timeline">${coming.length ? coming.map(row) : html`<p class="muted">${t("nothing")}</p>`}</div>
    ${past.length ? html`<details class="past" id="past-${kind}"><summary>${t("past")} (${past.length})</summary><div class="timeline">${past.map(row)}</div></details>` : ""}`;
}
const viewGigs = () => html`<h1 class="h">${t("gigs")}</h1>${timeline("gig")}`;
// The regular slot, e.g. "Weekly: Sunday 19:00, Týnec"
const regular = () => list(rehR.data).filter((e) => e?.repeat === "weekly" && isDate(e.date) && !e.cancelled && !(e.until < today()))
  .map((e) => html`<p class="regular">${t("weekly")}: <b>${fmt(e.date, { weekday: "long" })} ${[[e.start, e.end].filter(Boolean).join("–"), tx(e.place)].filter(Boolean).join(", ")}</b></p>`);
const viewRehearsals = () => html`<h1 class="h">${t("rehearsals")}</h1>${regular()}${timeline("rehearsal")}`;

/* ───── Songs ───── */
function viewSetlists() {
  const sets = setlists.map((s) => {
    const items = list(s.songs).map((id) => songs.find((x) => x.id === id) ?? { missing: id });
    const times = items.map((x) => secs(x.length)), open = times.filter((x) => x == null).length;
    return html`<section class="set" id="set-${s.id}"><h3>${tx(s.name)} ${s.sample ? badge("sample") : ""}</h3>
      <ol>${items.map((x) => x.missing ? html`<li class="todo">${x.missing} (${t("missingSong")})</li>`
        : html`<li><a href="#song-${x.id}">${tx(x.title)}</a><span class="k">${x.key}</span><span class="len">${x.length}</span></li>`)}</ol>
      <p class="set-total">${t("songs")}: <b>${items.length}</b>${open < items.length ? html` · ${t("total")} <b>${mmss(times.reduce((a, b) => a + (b ?? 0), 0))}</b>${open ? html` (+ ${open} ${t("untimed")})` : ""}` : ""}
      <button class="btn" data-print="set-${s.id}">${t("print")}</button></p></section>`;
  });
  return html`<h1 class="h">${t("setlists")}</h1><div class="sets">${sets.length ? sets : html`<p class="muted">${t("soon")}</p>`}</div>`;
}
function viewSongs() {
  const rows = songs.map((s) => html`<details class="song" id="song-${s.id}"><summary>
      <span class="ev-title">${tx(s.title)}</span>
      <span class="song-meta">${[s.key, s.bpm && `${s.bpm} BPM`, s.length].filter(Boolean).join(" · ")}</span>
      <span class="ev-tags">${s.status ? badge(s.status) : ""}${s.sample ? badge("sample") : ""}</span></summary>
    <div class="ev-body">${s.tuning ? html`<p>${t("tuning")}: <b>${tx(s.tuning)}</b></p>` : ""}
      ${list(s.chords).length ? html`<dl class="chords">${list(s.chords).map((c) => html`<div><dt>${tx(c.part)}</dt><dd><pre>${c.play}</pre></dd></div>`)}</dl>` : html`<p class="muted">${t("noChords")}</p>`}
      ${s.lyrics ? html`<p class="pre">${tx(s.lyrics)}</p>` : ""}${s.notes ? html`<p class="pre">${tx(s.notes)}</p>` : ""}
      <p class="actions">${extLink(s.moises, "Moises")}${extLink(s.youtube, t("youtube"))}</p></div></details>`);
  return html`<h1 class="h">${t("songs")}</h1><div class="timeline">${rows.length ? rows : html`<p class="muted">${t("soon")}</p>`}</div>`;
}

/* ───── Email to clubs ───── */
const demoUrl = (l) => new URL(`demo.html?lang=${l}`, location.href.split("#")[0]).href;
const mail = (part, l) => String(tx(demo.email?.[part], l)).trim().replace("[DEMO]", demoUrl(l));
function viewEmail() {
  const l = mailLang ?? lang();
  return html`<h1 class="h">${t("email")} ${demo.sample ? badge("sample") : ""}</h1>
    ${demo.email ? html`
    <div class="seg" role="group">${["cs", "en"].map((x) => html`<button data-mail="${x}" aria-pressed="${l === x}">${x === "cs" ? "CZ" : "EN"}</button>`)}</div>
    <div class="mail" lang="${l}"><p class="subject">${mail("subject", l)}</p><p class="pre">${mail("body", l)}</p></div>
    <p class="muted">${t("emailHint")}</p>
    <p class="actions"><button class="btn" data-copymail="subject">${t("copySubject")}</button><button class="btn" data-copymail="body">${t("copyBody")}</button><a class="btn" href="demo.html">${t("openDemo")}</a></p>` : ""}`;
}

/* ───── Page ───── */
const VIEWS = { gigs: viewGigs, rehearsals: viewRehearsals, setlists: viewSetlists, songs: viewSongs, email: viewEmail };
const viewFor = (h) => (VIEWS[h] ? h : { rehearsal: "rehearsals", set: "setlists", song: "songs" }[h.split("-")[0]] ?? "gigs");
let hash = decodeURIComponent(location.hash.slice(1));

function render() {
  const open = [...document.querySelectorAll("#app details[open]")].map((d) => d.id);
  const v = viewFor(hash);
  document.title = `${t(v)} · ${t("bandArea")} · Electromagnetic Mantra`;
  document.querySelectorAll("nav a").forEach((a) => a.toggleAttribute("aria-current", a.hash === `#${v}`));
  $("#app").innerHTML = html`${errorBox(errors)}${hasSample({ gigs: all.filter(isGig), rehearsals: all.filter((e) => !isGig(e)), songs, setlists, email: demo }[v]) ? html`<p class="sample-note">${t("sampleNote")}</p>` : ""}${VIEWS[v]()}`;
  open.forEach((id) => { const d = document.getElementById(id); if (d) d.open = true; });
}
function reveal() {
  const el = document.getElementById(hash);
  if (!el || !$("#app").contains(el)) return;
  for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
  el.scrollIntoView({ block: "start" });
}
function go() {
  hash = decodeURIComponent(location.hash.slice(1));
  render(); reveal();
}
addEventListener("hashchange", go);
document.addEventListener("click", (ev) => {
  const a = ev.target.closest("a[href^='#']");
  if (a && a.hash === location.hash) { ev.preventDefault(); go(); return; }
  const b = ev.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.mail) { mailLang = d.mail; render(); $(`[data-mail=${mailLang}]`).focus(); }
  if (d.copymail) copy(b, mail(d.copymail, mailLang ?? lang()));
  if (d.copylink) copy(b, linkTo(d.copylink));
  if (d.print) {
    const s = document.getElementById(d.print);
    s.classList.add("printing"); document.body.classList.add("print-set");
    addEventListener("afterprint", () => { s.classList.remove("printing"); document.body.classList.remove("print-set"); }, { once: true });
    print();
  }
  if (d.ics) saveIcs(all.find((x) => x.uid === d.ics), true);
});
setupLang(render);
reveal();
document.fonts.ready.then(reveal); // scroll again once the text has its final size
