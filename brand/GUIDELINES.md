# Kalam Data (كلام داتا): brand guide

> مش كلام فاضي… ده كلام داتا. Not idle talk: data talk.

## The idea

An Egyptian café sign at night. A speech-bubble board hangs from a wall bracket on two chains, its name spelled in old LED bulbs, with a glass of tea on top. *Kalam* is talk, *data* is what the talk is made of: sit down with a tea and ask the models a question.

The sign is alive in the app: it sways in the wind, the tea stays level and sloshes, the steam leans, and the letters boot with an old-power flicker before they hold. With reduced motion turned on, everything sits still and lit.

## Files (`brand/`)

| Use | File |
|---|---|
| Primary mark, animated (README, slides, web) | `sign/kalamdata-sign.svg` (font embedded, plays in an `<img>`) |
| Primary mark, still | `sign/kalamdata-sign.png` (1360 × 784) |
| Browser and devices | `icons/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-192/512.png`, `maskable-512.png` |
| App screenshots | `readme/home.png`, `readme/model.png` |

The live sign is the React component `web/src/KalamSign.tsx`: `variant="full"` for the home page and footer, `variant="nav"` for the header.

## Direction

The bracket always comes out of the wall on the reading-start side: the left in English, the right in Arabic. The glass moves to the far end with it. The lettering never mirrors.

## Colour

| Name | HEX | Role |
|---|---|---|
| Night teal (ink) | `#0E1B20` | The wall: header, hero, footer, panels |
| Board | `#12343D` | The sign's face |
| Brass | `#C9A15A` | Inner frame, chain rings |
| Bulb | `#FFE6A8` / `#FFD27A` | LED letters / marquee bulbs |
| Mint | `#8CC9A1` | Subtitle, glass rim, tea leaf |
| Tea | `#A8481A` (on paper), `#F2A65A` (on ink) | What moved: highlights, the live prediction, primary buttons |
| Paper | `#F3EFE6` | The room: results and charts |

In CSS these are the `--ink*`, `--paper*` and `--tea*` tokens in `web/src/styles.css`.

## Type

- **Lalezar** for the sign's name only (SIL Open Font License, bundled through `@fontsource/lalezar`).
- **Bricolage Grotesque** and **IBM Plex Sans Arabic** for interface text, **IBM Plex Mono** for labels and data.

## Don't

- Flip the letters with the bracket, or hang the bracket from the reading-end side.
- Light the sign in cold white or neon blue. The bulbs are warm tungsten.
- Put the sign on paper or a busy photo. It hangs on the night-teal wall.
- Use the blur glow at header size. Small versions keep the letters sharp.

## Notes

- Trademark clearance was not checked. Do a search before any commercial use.
