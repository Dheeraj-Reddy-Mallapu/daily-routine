# Daily Routine — Kinetic Exercise Coach

An open-source, swipe-through daily workout coach inspired by short-form vertical video feeds. Built with **React + TypeScript + Vite**, featuring a 15-joint articulated procedural SVG animation engine, live breathing guides, Web Audio chimes, optional Speech Synthesis voice coaching, and BMI-guided workout adaptation — running 100% locally in the browser.

**Live site (GitHub Pages):** `https://dheeraj-reddy-mallapu.github.io/daily-routine/`

---

## Features

- **Vertical Scroll-Snap Feed:** Full-viewport (`100dvh`) phase-coded slides for Warm-up, Cardio, Strength, Active Recovery, and Stretching.
- **15-Joint Articulated Motion Engine:**
  - Multi-keyframe Catmull-Rom spline trajectories (arm circles, hip rotations, alternating lunges, high-knee march, dynamic jog/walk gaits) and smooth hold curves (squats, push-ups, glute bridges, stretches).
  - 2.5D far/near limb depth shading, contextual props (wall & floor mat), ground shadow tracking, and a `1× / 0.75×` slow-motion form toggle.
  - `IntersectionObserver` pauses off-screen animations automatically.
- **Synchronized Dotted Breathing Ring:** Expands on **Inhale** (e.g., eccentric lowering in squats & push-ups or deep holds) and contracts on **Exhale** (pressing/driving up).
- **Hands-Free Auto-Flow Mode:** When **Auto** is enabled, starting a workout auto-starts Step 1 and automatically advances & starts each next exercise after a 3-second countdown.
- **Audio Chimes & Voice Coach:** Synthesized Web Audio tones (start, 3-2-1 pips, halfway switch, Jog/Walk transitions, completion chord) plus optional Web Speech API cues (`SpeechSynthesis`), paired with mobile vibration haptics and Screen Wake Lock.
- **Body Profile (Height, Weight & BMI Adaptation):**
  - Supports **Metric (`cm / kg`)** and **Imperial (`ft·in / lbs`)**.
  - Calculates BMI and adapts cardio intervals, push-up/rep cues, and rest durations across **Gentle / Joint-Care**, **Balanced**, and **Athletic** tiers.
  - Estimates personalized session calorie burn (`MET × weight_kg × duration`).
- **Light & Dark Themes + Accessibility:** Auto-syncs with OS theme, manual toggle, keyboard shortcuts, and `prefers-reduced-motion` support.
- **100% Private & Local-First:** Zero servers, zero tracking, zero accounts. Preferences stay in `localStorage`.

---

## Weekly Schedule

| Day | Recommended Plan | Focus |
| :--- | :--- | :--- |
| Mon / Wed / Fri | **Full body** | Warm-up, 10m jog/walk intervals, 2× strength circuits, stretches |
| Tue / Thu | **Easy run** | Warm-up, 21m conversational jog/walk intervals, leg stretches |
| Saturday | **Play day** | Warm-up, 30m enjoyable movement (cycling, yoga, sport), stretches |
| Sunday | **Rest** | Active recovery & sleep focus |

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Start / Pause active timer (or begin from overview) |
| `↑` / `↓` or `K` / `J` | Previous / Next slide |
| `A` | Toggle Auto-Flow mode |
| `M` | Mute / Unmute audio chimes |
| `V` | Toggle Voice Coach |
| `T` | Toggle Light / Dark theme |
| `R` | Reset current step timer |
| `Esc` | Close open drawer or modal |

---

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server
npm run build    # Type-check & build production bundle into dist/
npm run preview  # Preview production build locally
```

---

## Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and uses `base: './'` in `vite.config.ts`.

1. Push to the `main` branch on GitHub.
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. The workflow builds `dist/` and publishes the live site automatically on every push to `main`.

---

## Legal & Safety

- **License:** [MIT License](LICENSE)
- **Terms & Safety Disclaimer:** [TERMS.md](TERMS.md) — Educational fitness guidance only, not medical advice. Stop immediately if you feel chest pain, dizziness, or sharp joint pain.
- **Privacy Policy:** [PRIVACY.md](PRIVACY.md) — All data stays on your device.
