# AIM RANGE — 3D FPS Aim Training Platform

AIM RANGE is a browser-based 3D first-person aim training platform inspired by Valorant's tactical shooting mechanics. Built with **React**, **Vite**, **Tailwind CSS**, **Three.js**, **Node.js / Express**, and **MySQL / SQLite**.

---

## Key Features

- **Real-Time Three.js 3D Shooting Range**: First-person camera with Pointer Lock API (`unadjustedMovement` raw input preference), delta-time game loop, custom range grid shader, 3D weapon viewmodels, muzzle flash, bullet tracers, wall impacts, and object-pooled hit sparks.
- **4 Distinct Valorant-Inspired Weapons**:
  - **Vandal** (Semi-automatic precision rifle, high headshot lethality)
  - **Phantom** (Full-automatic suppressed rifle with spray pattern)
  - **Ghost** (Suppressed tactical semi-auto sidearm, fast recovery)
  - **Sheriff** (Heavy 6-round revolver with high recoil & 1-tap headshots)
- **10 Functional Aim Training Modes**:
  1. Static Target Training
  2. Grid Shot
  3. Flick Shot
  4. Tracking Training (Horizontal, Vertical, Random)
  5. Moving Bot Training (3D bots with head & body hitboxes)
  6. Reflex Training
  7. Micro Adjustment
  8. Multi-Target Switching
  9. Speed Shot
  10. Headshot Only
- **Mouse DPI & Sensitivity Engine**: Valorant `0.07°/count` yaw calibration, live **eDPI** and **cm/360°** calculation, horizontal/vertical/ADS multipliers, FOV scaling, smoothing toggle, presets, and instant in-range testing.
- **Crosshair Studio**: Pixel-accurate preview synced 1:1 with the in-game HUD, color presets & custom HEX, inner/outer lines, dot, outline, dynamic movement/firing error, multiple profiles, and JSON import/export.
- **Guest Mode & Authenticated Sync**: Play immediately as a guest (saved in `localStorage`) or register/login with JWT authentication to persist settings, history, and compete on the server-validated global leaderboard.
- **Procedural Web Audio Engine**: Synthesized per-weapon gunfire, reload mechanics, hitmarkers, headshot confirmation dings, target destruction, countdowns, and UI clicks with separate channel volume sliders.

---

## Local Installation & Running

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
By default, `DB_TYPE=sqlite` uses Node 22's built-in SQLite (`./server/data/aimforge.sqlite`) with zero external setup. To use MySQL 8+, set `DB_TYPE=mysql` and configure `MYSQL_*` credentials, then import `server/db/schema.sql`.

### 3. Run Frontend & Backend
Open two terminals:
```bash
# Terminal 1: Start Express API Server (port 4000)
npm run server:dev

# Terminal 2: Start Vite React Dev Server (port 5173)
npm run dev
```
Open `http://localhost:5173` in your desktop browser.

### 4. Run Tests & Production Build
```bash
npm test
npm run build
```

---

## Deployment

- **Frontend (Vercel)**: Connect your GitHub repo to Vercel. Set `VITE_API_URL` to your deployed Express API URL (e.g. `https://api.yourdomain.com/api`). `vercel.json` handles client-side SPA routing.
- **Backend (Render / Railway / Fly.io / VPS)**: Deploy `server/index.js` (`npm run server`) with `DB_TYPE=mysql`, `JWT_SECRET`, and `CORS_ORIGIN` configured. Apply `server/db/schema.sql` to your MySQL database.
