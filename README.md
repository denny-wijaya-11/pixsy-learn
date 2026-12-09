# Pixsy Learn — 2D Virtual Campus & Gamified Study Platform

**Devora Labs • STACK 2026 — Google Developer Group on Campus (GDGoC) ITB**  
**Selected Case:** Case 1 — Smarter Campus and Learning

Pixsy Learn is a browser-based 2D virtual campus ecosystem combining interactive study spaces (Library, Cozy Lofi Cafe, Coding & AI Lab), real-time focus status tracking, interest-based peer discovery (**Auto-Match**), built-in cozy ambient audio, and RPG-style gamification (Level, EXP, Achievements).

---

## Key Features

- **Fullscreen 2D Virtual Campus (Phaser 3 — 60 FPS):** Walk around 3 distinct pixel-art study spaces using `WASD` / Arrow keys, sit at empty study desks with `[E]`, and send quick emotes (`1`–`4`) or live speech bubble chats.
- **Focus Timer & Pomodoro Presets:** Built-in Stopwatch, Pomodoro 25m, Deep Work 50m, and 1m Demo mode integrated directly into the floating HUD.
- **Built-in Cozy Ambient Audio:** Procedural Web Audio API synthesizer featuring Rain, Lofi Beats, and Cafe ambience with live volume controls and 8-bit SFX.
- **Gamification & Accountability:** Earn EXP, level up, unlock achievement badges, and review your study session history.
- **Auto-Match Peer Discovery:** Interest-tag filtering and weighted compatibility matching to connect students across majors, with instant Google Meet collaboration links.
- **PWA Ready:** Configured with `manifest.json` for fast cross-device access.

---

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript
- **2D Engine:** Phaser 3 (Arcade Physics, WebGL, Pixel Art)
- **Styling & HUD:** Tailwind CSS (Retro Pixel / Cozy Campus UI)
- **Backend & Realtime:** Supabase (PostgreSQL, Auth, Realtime Broadcast/Presence)

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
