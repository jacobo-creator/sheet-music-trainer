# Sheet Music Trainer

A mobile-friendly web app for learning to read sheet music. Started life as a
Chrome extension for a 19-string lyre; now it's a general note-reading trainer
you can run on your phone.

## What you can practise

| Topic | What it teaches |
|-------|-----------------|
Practice is split into **General** music-reading and per-**Instrument** layouts:

**General**
| Topic | Teaches |
|-------|---------|
| **Treble / Bass clef** | Naming notes on each staff (with an optional ledger-line level) |
| **Sharps & flats** | What ♯ and ♭ do to a note |
| **Note lengths** | Whole, half, quarter, eighth, sixteenth & dotted notes, and their beats |
| **Rests** | The symbols for silence and how long they last |
| **Time signatures** | What 4/4, 3/4, 2/4 and 6/8 mean |
| **Ear training** | Hear an anchor C, then a note — name what you heard |
| **Mixed** | A bit of everything |

**Instruments** (with a live layout diagram)
| Instrument | Teaches |
|-----------|---------|
| **Lyre** | Matching the 19 string numbers to notes, both directions |
| **Violin** | The four open strings (G D A E) and first-position finger placements |

Three ways to use it, via the tabs at the top:

- **Practice** — free play on any topic; your streak and score are saved.
- **Lessons** — a guided path of 9 lessons that unlock in order as you pass them.
- **Learn** — a cheat-sheet reference (staff diagrams, mnemonics, tables) for your phone.

Every answer comes with a plain-language explanation, so you learn as you go.
**Sound** plays when you answer — the real pitch for a note, the held length for
a note value, and a tap for each beat of a time signature (toggle with 🔊/🔇).
The lyre strings light up on treble-clef and lyre questions, showing which string
to pluck. Progress and settings are saved on the device.

## Run it on your computer

It's just static files — open a terminal in this folder and start any web server:

```bash
python -m http.server 8000
```

Then visit **http://localhost:8000** in your browser.

(Opening `index.html` directly as a file works too, but a web server is needed
for the offline / "add to home screen" features.)

## Get it on your phone

**Option A — same Wi-Fi network (quickest):**
1. Run the server command above on your computer.
2. Find your computer's local IP (e.g. `192.168.1.20`).
3. On your phone's browser, go to `http://192.168.1.20:8000`.
4. Use the browser menu → **Add to Home Screen**. It now behaves like an app,
   full-screen and available offline.

**Option B — host it for free:** upload this folder to any static host
(GitHub Pages, Netlify, Cloudflare Pages, Vercel). Open the URL on your phone
and **Add to Home Screen**.

## Files

- `index.html` – page structure
- `styles.css` – styling (light + dark mode, mobile-first)
- `app.js` – quiz logic and all the notation drawing (pure SVG)
- `manifest.webmanifest` – makes it installable as an app
- `sw.js` – service worker for offline use
- `icons/` – app icons
