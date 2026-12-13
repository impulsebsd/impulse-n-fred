# Impulse N-Fred

A rope-tethered forest climb. **Impulse** and **N-Fred** are bound by a living vine as they scale a bioluminescent grove of Fibonacci spirals, phyllotaxis seed heads, Seed of Life blooms, and vesica arches.

**Play:** https://impulsebsd.github.io/impulse-n-fred/

Remastered from [krunked-fpv/krunked-n-fred](https://github.com/krunked-fpv/krunked-n-fred).

## Play

- **Signal Spire** — a new ascent where a taut rope turns a jump into an Impulse launch. On a phone, pick **Signal Spire with AI N-Fred**.
- **Co-op mountain, Jeff, laboratory, time trials, and online room codes** are still here.
- Progress, settings, glow, and an in-progress climb are stored in `localStorage`. Continue is on the title screen.

## Touch

Phones and tablets get a joystick plus large buttons for jump, grab, anchor, pull, flag, the checkpoint bird, emote, and pause. Layouts fit portrait (390×844) and landscape (844×390), respect safe areas, and block pinch-zoom and scroll bounce on the playfield. Add it to your home screen for a fullscreen app.

## Controls

| Action | Impulse | N-Fred | Touch |
| --- | --- | --- | --- |
| Move | `A` / `D` or stick | Arrows | Joystick |
| Jump | `Space` | `Enter` | Jump |
| Grab | `Left Shift` | `Right Shift` | Grab |
| Anchor | `C` | `/` | Anchor |
| Pull rope | `Q` | `.` | Pull |
| Flag / bird | `F` / hold `R` | `F` / hold `R` | Flag / Bird |
| Pause | `Esc` | `Esc` | Pause |

## Scripts

```bash
npm install
npm run dev
npm run typecheck
npm run test
npm run build
```
