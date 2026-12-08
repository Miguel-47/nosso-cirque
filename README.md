# Nosso Cirque

A gift page: a night garden, an egg that hatches, a message, then the reveal and a button that opens the ticket PDF on Google Drive.
Live at **https://miguel-47.github.io/nosso-cirque/**. The QR code `qr-nosso-cirque.png` (kept on your PC, not in the repo) points there.

## Changing the text

All the words on the site are in [`docs/textos.json`](docs/textos.json).

- **On github.com:** open `docs/textos.json`, click the pencil, change the text between the quotes, then click **Commit changes**. The site updates in about a minute.
- **On your PC:** edit the same file, then `git add docs; git commit -m "Texto"; git push`. Run `git pull` first if you edited on github.com.

Keep the quotes and commas as they are. If the page shows only the garden with no words, the file has a typo.

## On the day: give her access to the tickets

In Google Drive, open the PDF → Share → add her Gmail as **Viewer** → **untick "Notify people"** → Share.
The link stays the same. Her phone must be signed into that Gmail.

## What protects what

- **Tickets:** only on Google Drive, set to **Restricted**. Google checks who is signed in; anyone else gets a sign-in page, not the PDF.
- **Everything else is public:** the page, the texts (message, date, seats) and this repo. Anyone with the address can read them.
- Once she downloads the PDF, it's a normal file. It also contains 2 invoice pages with your name and NIF.

## Files

| Path | What it is |
| --- | --- |
| `docs/textos.json` | All the text, and the Drive link |
| `docs/index.html`, `shell.css`, `shell.js` | Entrance: garden, egg, "Abrir" button, sound |
| `docs/gift.html`, `gift.css`, `gift.js` | After "Abrir": hatching, message, reveal, tickets |
| `docs/fonts/` | Self-hosted fonts (Cormorant, Jost) |
| `test/` | Screenshot walk-through and checks (need `npm install` once) |

## Tests

```powershell
python -m http.server 8765 --directory docs
node test/flow.mjs http://127.0.0.1:8765/
node test/security.mjs http://127.0.0.1:8765/
node test/perf.mjs http://127.0.0.1:8765/
```
`perf.mjs` plays the gift on a phone-sized screen with the CPU slowed 4×, scrolls after the reveal and replays it, and prints main-thread time per frame (budget 16.7 ms), repaints per second, and nodes, listeners and memory after each replay.

Keep every looping animation on a plain HTML element (`transform` or `opacity` only). Chrome cannot run an animation on the GPU when it is applied to an SVG element, so it redraws the whole picture on every frame; that is what made phones struggle and crash.
Both scripts also work on the live address.
