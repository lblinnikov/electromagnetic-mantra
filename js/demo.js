import { t, tx, html, load, errorBox, list, badge, setupLang, url } from "./shared.js?v=5";
const [demoR, songsR] = await Promise.all([load("demo"), load("songs")]);
const d = demoR.data ?? {}, errors = [...demoR.errors, ...songsR.errors];
const ytId = (u) => /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/.exec(u ?? "")?.[1];
const photo = (s) => (/^photos\/[\w.\-]+$/.test(s ?? "") ? s : url(s));

function render() {
  document.title = "Electromagnetic Mantra";
  const set = list(songsR.data?.setlists).find((s) => s.id === d.setlist);
  const items = list(set?.songs).map((id) => list(songsR.data?.songs).find((s) => s.id === id)).filter(Boolean);
  const videos = list(d.videos).filter((v) => ytId(v.url)), photos = list(d.photos).filter((p) => photo(p.src));
  const soon = html`<p class="muted">${t("soon")}</p>`;
  document.querySelector("#app").innerHTML = html`${errorBox(errors)}${d.sample ? html`<p class="sample-note">${t("sampleNote")} ${badge("sample")}</p>` : ""}
    <section class="next pitch"><p class="tagline">${tx(d.tagline)}</p><p class="pre bio">${tx(d.bio)}</p></section>
    <h2 class="h">${t("videos")}</h2>${videos.length ? html`<div class="videos">${videos.map((v) => html`<button class="video" data-yt="${ytId(v.url)}"
      style="background-image:url(https://i.ytimg.com/vi/${ytId(v.url)}/hqdefault.jpg)"><span>${t("play")}: ${tx(v.title)}</span></button>`)}</div>` : soon}
    <h2 class="h">${t("photos")}</h2>${photos.length ? html`<div class="photos">${photos.map((p) => html`<figure><a href="${photo(p.src)}"><img loading="lazy" src="${photo(p.src)}" alt="${tx(p.alt)}"></a>${p.credit ? html`<figcaption>© ${p.credit}</figcaption>` : ""}</figure>`)}</div>` : soon}
    <div class="sets"><section class="set"><h3>${t("setlist")}</h3>${items.length ? html`<ol>${items.map((s) => html`<li><span>${tx(s.title)}</span><span class="len">${s.length}</span></li>`)}</ol>` : soon}</section>
    <section class="set"><h3>${t("tech")}</h3>${list(d.tech).length ? html`<ul>${list(d.tech).map((x) => html`<li>${tx(x)}</li>`)}</ul>` : soon}</section></div>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-yt]"); if (!b) return;
  const f = document.createElement("iframe");
  Object.assign(f, { className: "video", src: `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1`, allow: "autoplay; encrypted-media; picture-in-picture", allowFullscreen: true, title: b.textContent });
  b.replaceWith(f);
});
setupLang(render);
