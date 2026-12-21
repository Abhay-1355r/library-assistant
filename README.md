# Library Assistant

A calm, offline-first Pomodoro timer and study workspace built with vanilla HTML, CSS, and JavaScript. Designed for daily library study sessions with nature photography backgrounds, local soundscapes, and zero cloud accounts or tracking.

## Features

- **Focus Timer & Presets**: Switch between Pomodoro (`25/5/15`), Library (`50/10/20`), Deep Study (`90/15/30`), and Quick Sprint (`15/3/10`), or set custom durations in Settings.
- **Live Minute-by-Minute Tracking**: Logs every elapsed focus minute to `today`, `all-time`, your 7-day history, the activity heatmap, your streak, and the active subject. Breaks are excluded.
- **Cross-Tab Protection & Recovery**: Saves active/paused timer state across refreshes, recovers `+5m` extensions and 4-dot cycle progress, and automatically pauses a duplicate tab if you start a timer in another tab.
- **Quiet Library Tools**: Visual-only silent pulse alert, subtle 12-hour `ends at` timestamp, auto-dimming controls while running, Screen Wake Lock, `+5m` / `skip` break actions, and 20-20-20 break nudges.
- **Natural Themes & Real Sounds**: Three local forest photography themes (`Sunlit Forest`, `Misty Pines`, `Pine Lake`), muted solid tone themes, custom background photo upload, local MP3 alert chimes, soft rain loop, and Web Audio brown noise.
- **Tasks Drawer**: Collapsible low-profile task list with priorities (`high` / `med` / `low`), deadlines with overdue indicators, task pinning above the timer, and `clear completed`.
- **Study Hub**:
  - Daily study goal and current/best study streaks
  - 16-week activity heatmap
  - Weekly and monthly analytics with subject breakdown and real-data insights
  - Subject-wise tracking and per-subject syllabus checklists
  - Exam countdowns and spaced-repetition revision scheduler (`+1d`, `+3d`, `+7d`, `+14d`)
  - Daily timetable with inline validation and interactive month calendar planner
- **Local-First & Offline PWA**: Installable via `manifest.webmanifest` and cached offline by `sw.js`. Includes **Export JSON / Import JSON** backup under **Settings > General**.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start or pause timer |
| `R` | Reset timer |
| `T` | Toggle tasks drawer |
| `H` | Open Study Hub |
| `F` | Toggle fullscreen focus mode |
| `Escape` | Close open modal, drawer, or menu |

## Run Locally

Open `index.html` through any local static server so the Service Worker works properly:

```bash
python3 -m http.server 8765
```

Then visit `http://localhost:8765/`.

## Project Structure

```text
.
├── index.html             # App markup, Settings modal, and Study Hub
├── styles.css             # Themes, layout, responsive styles, and accessibility rules
├── app.js                 # Timer, persistence, recovery, tasks, audio, and backup
├── study-hub.js           # Goals, streaks, heatmap, analytics, subjects, exams, planner
├── sw.js                  # Service worker (network-first code, cache-first media)
├── manifest.webmanifest   # PWA manifest
└── assets/                # Background photos, app icon, and MP3 sounds
```

## Privacy & Storage

All settings, tasks, study history, plans, and custom backgrounds are stored locally in your browser's `localStorage`. No backend, analytics, or login is required.

## License

[MIT](LICENSE)
