// The public home page: gigs, with only what fans should see
import { t, tx, html, extLink, load, errorBox, hasSample, today, fmt, dayMonth, countdown, setupLang } from "./shared.js?v=5";
import { readEvents, title, names, badges, sub, saveIcs } from "./events.js?v=5";

const res = await load("gigs"), errors = [...res.errors];
// Tentative gigs stay in the band area until they are confirmed
const gigs = readEvents([[res, "gig", "gigs.yml"]], errors).filter((e) => e.status !== "tentative");

const facts = (e) => [["doors", e.times?.doors], ["show", e.times?.show ?? e.times?.set], ["entry", tx(e.entry)]].filter(([, v]) => v);
const links = (e) => html`<p class="actions">${extLink(e.fb, t("fb"))}${extLink(e.tickets, t("tickets"))}${extLink(e.map, t("map"))}
  ${e.off || e.date < today() ? "" : html`<button class="btn" data-ics="${e.uid}">${t("ics")}</button>`}</p>`;

function hero(e) {
  if (!e) return html`<section class="next empty"><h2>${t("nothing")}</h2></section>`;
  return html`<section class="next" id="${e.uid}">
    <p class="next-label">${t("nextGig")} ${badges(e)}</p>
    <div class="next-date"><time datetime="${e.date}">${dayMonth(e.date)}</time><span>${fmt(e.date, { weekday: "long" })}</span></div>
    <p class="count"><span>${countdown(e.date)}</span></p>
    <div class="next-what"><h2>${title(e)}</h2><p class="next-sub">${sub(e)}</p>${e.event ? html`<p>${tx(e.event)}</p>` : ""}
      <dl class="facts">${facts(e).map(([k, v]) => html`<div><dt>${t(k)}</dt><dd>${v}</dd></div>`)}</dl>${links(e)}</div>
  </section>`;
}
const row = (e) => html`<article class="ev k-gig${e.off ? " off" : ""}" id="${e.uid}"><div class="row">
    <time datetime="${e.date}"><b>${dayMonth(e.date)}</b><span>${fmt(e.date, { weekday: "short" })}</span></time>
    <div class="ev-main"><h3 class="ev-title">${title(e)}</h3><p class="ev-sub">${sub(e)}</p>
      ${facts(e).length ? html`<p class="ev-sub">${facts(e).map(([k, v]) => `${t(k)} ${v}`).join(" · ")}</p>` : ""}${e.event ? html`<p class="ev-sub">${tx(e.event)}</p>` : ""}</div>
    <div class="ev-tags">${badges(e)}${links(e)}</div></div></article>`;

function render() {
  const now = today(), coming = gigs.filter((e) => e.date >= now), past = gigs.filter((e) => e.date < now).reverse();
  const next = coming.find((e) => !e.off), rest = coming.filter((e) => e !== next);
  const open = document.querySelector("#past")?.open;
  document.title = "Electromagnetic Mantra";
  document.querySelector("#app").innerHTML = html`${errorBox(errors)}${hasSample(gigs) ? html`<p class="sample-note">${t("sampleNote")}</p>` : ""}
    ${hero(next)}${rest.length ? html`<h2 class="h">${t("moreGigs")}</h2><div class="timeline">${rest.map(row)}</div>` : ""}
    ${past.length ? html`<details class="past" id="past"${open ? html` open` : ""}><summary>${t("past")} (${past.length})</summary><div class="timeline">${past.map(row)}</div></details>` : ""}`;
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-ics]");
  if (b) saveIcs(gigs.find((e) => e.uid === b.dataset.ics), false);
});
setupLang(render);
document.fonts.ready.then(() => {
  const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!el) return;
  const d = el.closest("details"); if (d) d.open = true;
  el.scrollIntoView();
});
