# Electromagnetic Mantra: band hub

Static CZ/EN site. Edit the files in `data/` on GitHub and the site updates in about a minute.

**Everything here is public, including old versions.** No fees, phone numbers, home addresses or private contacts.

## Pages
- `index.html`: public, upcoming gigs without band logistics
- `demo.html`: public, for clubs
- `band.html`: band area with logistics, rehearsals, setlists, songs and the email to clubs. Both public pages link to it at the top right. **It is not protected**: anyone who opens it, or who looks at this repo, can read it until login exists.

| File | What |
| --- | --- |
| `data/gigs.yml` | gigs |
| `data/rehearsals.yml` | rehearsals |
| `data/songs.yml` | songs, chords, Moises links, setlists |
| `data/demo.yml` | page for clubs (`demo.html`) and the email to them (`band.html`) |

## Add a gig
Paste into `data/gigs.yml` and delete the lines you don't know yet. Keep the spaces at the start of lines, and quote times.
Inside `{cs: ..., en: ...}`, quote any text that contains a comma or colon: `{cs: "Set, dvakrát", en: "Set, twice"}`.

```yaml
- date: 2027-05-01
  status: confirmed        # confirmed / tentative / cancelled
  venue: Venue name
  city: Praha
  map: https://...
  fb: https://...
  tickets: https://...
  bands: [Band A, Band B]
  event: Name of the night
  times:
    meet: "15:30"
    loadin: "17:00"
    soundcheck: "17:30"
    doors: "19:00"
    show: "20:00"          # first band starts
    set: "20:45"           # we play
    length: 45
    curfew: "23:00"
  travel:
    how: {cs: Dodávka, en: Van}
    driver: First name
    riders: [First name, First name]
    from: {cs: Zkušebna, en: Rehearsal room}
    depart: "16:00"
  backline:                # ours / venue / shared / unknown
    drums: ours
    bass: venue
    guitars: ours
    pa: venue
  lineup: [Name, Name]
  setlist: setlist-id      # from songs.yml
  entry: 200 Kč            # ticket price for the audience, not our fee
  merch: T-shirts
  food: ""
  sleep: ""
  notes: ""
```

## Rehearsals
The regular weekly rehearsal is one entry with `repeat: weekly` in `data/rehearsals.yml`. To cancel a week, add its date to `skip`. To change one week, add a separate entry with that date.

## Add a setlist
In `data/songs.yml`, copy a whole block under `setlists:`, change the `id` and `name`, and list the song ids in playing order:

```yaml
  - id: prague-2027
    name: Prague 2027
    songs:
      - intro
      - abyss
      - wheels
```

New songs also go under `songs:` with an `id` and `title`. To attach a setlist to a gig, add `setlist: prague-2027` to that gig in `data/gigs.yml`.

## After changing css or js
Raise the `?v=` number everywhere (all html files and the imports in `js/`), so browsers never mix old and new files. Not needed for `data/`.

## Run locally
`python3 -m http.server 8137`, then open http://localhost:8137
