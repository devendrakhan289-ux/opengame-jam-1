# FOLDLIGHT (折光叠影)

> **Genre:** Puzzle & Casual · **Created for:** OpenGame Game Jam #1  
> **Play Live in Browser:** https://devendrakhan289-ux.github.io/opengame-jam-1/  
> **Repository:** https://github.com/devendrakhan289-ux/opengame-jam-1  
> **Tech Stack:** Zero-dependency Vanilla HTML5 Canvas + CSS3 + Procedural Web Audio API Synthesizer

**Foldlight** is an original spatial-symmetry & color-fusion puzzle game. Instead of moving pieces one tile at a time, you **fold the luminous 6×6 crystal sheet along any grid crease like glowing origami**—reflecting primary light orbs onto their mirror positions to fuse harmonic colors, trigger 4-way resonance lasers, and detonate rainbow Prism Novas that shatter etched Crystal Seals.

---

## Screenshots

| Act 1 — Holographic Mirror Preview | Act 4 — Multi-Seal Symmetry Combo | Run Complete — Grand Convergence |
| :---: | :---: | :---: |
| ![Holographic Fold Preview](screenshots/01-fold-preview.png) | ![Multi-Seal Combo Preview](screenshots/02-multi-seal-combo.png) | ![Victory Rank Summary](screenshots/03-victory-summary.png) |

---

## Core Gameplay & Rules

1. **Symmetry Folding:** Hover over any glowing **edge tab** or **grid crease** (or **click-and-drag** any orb toward its mirror target) to inspect the live holographic preview, then click/release to fold that flap over the mirror line.
2. **Chromatic Color Fusion:**
   - **Cyan (`C`) + Magenta (`M`) → Violet (`★`)**
   - **Cyan (`C`) + Amber (`A`) → Emerald (`⬡`)**
   - **Magenta (`M`) + Amber (`A`) → Coral (`✦`)**
   - **All 3 Primaries (`C + M + A`) → Prism Nova (`☀`)** — Detonates a `3×3` + full row/column shockwave, shattering every seal in range and restoring **`+2 Bonus Folds`**!
   - **Same Color + Same Color → Cross Laser (`┼`)** — Upgrades the orb and fires a 4-way resonance beam across its entire row and column, shattering matching seals remotely.
3. **Win & Loss Conditions (2–5 Minute Runs):**
   - **Victory:** Shatter all etched floor **Crystal Seals** across **5 escalating Acts** before **Folds Left** reaches `0` (earns Rank `S+ / S / A / B` + unlocks **Endless Mode Act 6+**).
   - **Combo Energy:** Shattering **2 or more seals** in a single fold awards **`+1 Bonus Fold`** and increases your Combo Multiplier; clearing each Act restores **`+4 Folds`**.
   - **Tactical Tools:** Each Act grants **`1 Undo`** (`Z`), **`1+ Prism Shift`** (`X`, cycles primary orb colors; recharged by Prism Novas), and a 2-ply lookahead **`Show Hint`** (`H`).

---

## Controls

| Input | Action |
| :--- | :--- |
| **Mouse Hover + Click** | Preview & fold along any margin tab or interior grid crease |
| **Click & Drag (Mouse / Touch)** | Drag any tile/orb across the board to fold onto the target mirror cell |
| `Tab` / `[` / `]` | Cycle through all 20 bidirectional symmetry creases |
| `Space` / `Enter` | Execute currently previewed fold |
| `Z` | **Undo** last fold (`1` charge per Act) |
| `X` | **Prism Shift** — cycle primary orbs (`C → M → A → C`) |
| `H` | **Show Hint** — highlight a high-value 1-to-2-step fold |
| `M` | Toggle procedural Web Audio sound effects (`SFX ON / MUTED`) |
| `R` | Start a **New Run** |
| `?` | Open in-game **How to Play** overlay |

---

## Running Locally

Foldlight is a **100% self-contained static web game** with zero build step, zero backend, and zero external CDN requests.

### Option 1 — Open Directly
Double-click `index.html` in any modern desktop or mobile browser (Chrome, Safari, Firefox, Edge).

### Option 2 — Local Static Server
```bash
python3 -m http.server 8080
# Then open http://localhost:8080 in your browser
```

---

## Project Structure

- `index.html` — Semantic layout, HUD, Color Fusion recipe sidebar, and Victory / Rules modals
- `style.css` — Responsive obsidian-glass & aurora UI styling (desktop-first, mobile-compatible)
- `game.js` — 20-crease bidirectional origami engine, deterministic preview/solver simulation, 3D flap-flip animation, and particle/laser VFX
- `audio.js` — Procedural Web Audio API pentatonic glass-marimba synthesizer
- `screenshots/` — Real in-game screenshots captured during live browser playtesting
