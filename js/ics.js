// Builds one calendar event. Times in the data are Prague time and are written out as UTC.
const HOUR = 36e5, DAY = 864e5;
function pragueToUtc(date, time) {
  const wall = Date.parse(`${date}T${time.padStart(5, "0")}:00Z`);
  const offset = (ms) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Prague", hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })
      .formatToParts(ms).map((x) => [x.type, +x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms;
  };
  return wall - offset(wall - offset(wall));
}
const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
const text = (s) => String(s).replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
// Lines may be at most 75 bytes; never split inside a character
function fold(line) {
  const enc = new TextEncoder();
  let out = "", size = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (size + n > 74) { out += "\r\n "; size = 1; }
    out += ch; size += n;
  }
  return out;
}
const isTime = (v) => /^\d{1,2}:\d{2}$/.test(v ?? "");

export function buildIcs({ uid, title, date, start, end, minutes, location, description, url, tentative }) {
  let when;
  if (isTime(start)) {
    const from = pragueToUtc(date, start);
    let to = isTime(end) ? pragueToUtc(date, end) : from + (minutes ? minutes * 6e4 : 3 * HOUR);
    if (to <= from) to += DAY; // ends after midnight
    when = [`DTSTART:${stamp(from)}`, `DTEND:${stamp(to)}`];
  } else {
    const day = (ms) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, "");
    const d = Date.parse(`${date}T00:00:00Z`);
    when = [`DTSTART;VALUE=DATE:${day(d)}`, `DTEND;VALUE=DATE:${day(d + DAY)}`];
  }
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Electromagnetic Mantra//Hub//EN", "BEGIN:VEVENT",
    `UID:${uid}@electromagnetic-mantra`, `DTSTAMP:${stamp(Date.now())}`, ...when,
    `SUMMARY:${text(title)}`, location && `LOCATION:${text(location)}`, description && `DESCRIPTION:${text(description)}`,
    `URL:${url}`, `STATUS:${tentative ? "TENTATIVE" : "CONFIRMED"}`, "END:VEVENT", "END:VCALENDAR", ""]
    .filter((l) => l !== undefined && l !== false && l !== null).map(fold).join("\r\n");
}
export function download(name, body) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
  a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
