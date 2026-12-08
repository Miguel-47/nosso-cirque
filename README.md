# Nosso Cirque

A gift page: a night garden, an egg that hatches, a message, then the reveal and a button that opens the original ticket PDF.
The page is on GitHub Pages. The PDF is **not on GitHub**: it stays on Google Drive, shared only with her Gmail.

## What's in the folder

| Path | What it is | Goes to GitHub? |
| --- | --- | --- |
| `src/` | Entrance (garden, egg, "Abrir" button, sound). Contains nothing about the surprise. | yes |
| `private/textos.json` | All the text on the site, plus the Drive link. | no (gitignored) |
| `private/gift.*` | The experience after "Abrir" (hatching, message, reveal, tickets). | no |
| `private/bilhetes.pdf` | Local copy of the original PDF, for reference; the build doesn't use it. | no |
| `build.mjs` | Builds the publishable site into `docs/`. | yes |
| `docs/` | What GitHub Pages serves: the entrance and `g.json` (the gift). | yes |
| `test/` | Screenshot flow and checks. | yes (outputs ignored) |

`private/` never leaves your PC. **Keep a backup of it**: without it you can't change the site.

## Changing text and republishing

1. Edit `private/textos.json`. Lines marked `FACTO` come from the ticket.
2. Build:
   ```powershell
   node build.mjs
   ```
3. Publish:
   ```powershell
   git add docs; git commit -m "Atualizar"; git push
   ```
   GitHub Pages updates within a minute or two.

## On the day: give her access to the tickets

In Google Drive → the PDF → Share → add her Gmail as **Viewer** → **untick "Notify people"** → Share.
The link stays the same, and her phone must be signed into that Gmail.

## What protects what

- **Tickets:** only on Google Drive, with access set to **Restricted**. Google checks who is signed in. Anyone without access (including anyone who finds the link) gets a sign-in page, not the PDF. `test/security.mjs` checks this.
- **The page itself is public**, with no password. Anyone who has the address can see the message, the date and the seats. The repo is public too, so it appears on your GitHub profile.
- Once she downloads the PDF, it's a normal file that can be forwarded. It also includes 2 invoice pages with your name and NIF.
- `noindex`/`robots.txt` ask search engines not to list the page. That's a courtesy, not protection.

## Tests

```powershell
python -m http.server 8765 --directory docs
node test/flow.mjs http://127.0.0.1:8765/
node test/security.mjs http://127.0.0.1:8765/
```

`flow.mjs` walks the whole experience at 5 screen sizes, saves screenshots to `test/shots/` and checks that the button opens the Drive link.
Add `$env:RM=1` before it to test with reduced motion.
`security.mjs` checks that nothing on the entrance gives the surprise away, that no ticket file is on the site, and that Drive refuses an anonymous visitor.
It works on the live URL too.
