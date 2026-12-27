# SG Safety Next — Singapore Public Safety & AED Response Platform

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fzijian99%2Fsgsafety-next)

A modern, production-ready **Singapore Public Safety & Automated External Defibrillator (AED) Response Web App** built with **Vite 6, React 19, TypeScript (strict), Tailwind CSS v4, React Router v7, Leaflet, and Firebase SDK v11**.

Re-engineered from the ground up out of the legacy NTU CZ2006 prototype into a dual-role (**Citizen Volunteer** + **Community First Responder**) civic safety platform with live `data.gov.sg` AED integration, deterministic + optional Gemini AI Safety Co-Pilot, persistent accessibility controls, and zero-config Vercel public demo deployment.

---

## Screenshots

### 1. App Download Landing Page & Interactive Mobile Preview
![Home Page](docs/screenshots/01-home.png)

### 2. Interactive Singapore AED Map (`data.gov.sg` Live Feed + Verified Registry)
![AED Map](docs/screenshots/02-aed-map.png)

### 3. Citizen Hazard Reporting & AI Safety Co-Pilot (995/999 Red-Flag Guardrails)
![Citizen AI Report](docs/screenshots/03-citizen-report-ai.png)

### 4. Responder Operations & AED Maintenance Workbench
![Responder Workbench](docs/screenshots/04-responder-workbench.png)

### 5. Interactive CPR, AED & Singapore 995 / 999 First-Aid Playbook
![CPR Guide](docs/screenshots/05-cpr-guide.png)

---

## Key Features

- **Interactive Singapore AED Locator (`/aed-map`)**
  - Pulls live SCDF AED registry records from `data.gov.sg` and seamlessly blends them with an audited 36-landmark Singapore fallback dataset (with 2-digit postal sector coordinate fallback) so critical AED search works even offline or under API rate limits.
  - Supports browser GPS proximity ranking, 6-digit Singapore postal code search (OneMap + local sector fallback), 24-hour / Operational filtering, floor & unit details, battery/pad expiry visibility, and one-tap Google Maps navigation.
- **Citizen Safety Portal (`/citizen` & `/citizen/report`)**
  - One-sentence **Citizen AI Safety Co-Pilot** auto-classifies hazard category & severity, pre-fills the report form, and enforces hard red-flag alerts instructing immediate **995 (SCDF)** or **999 (SPF)** calls with step-by-step first-aid instructions.
  - Interactive Leaflet click-to-pin map, live incident status lifecycle (`Open` → `Dispatched` → `Resolved`), and community incident verification.
- **Responder Operations & AED Maintenance Workbench (`/responder`)**
  - Wide dual-pane command desk: severity-sorted incident queue with search/status filtering on the left, and 4 spacious independent tabs on the right (**Incident Detail & Map**, **Dispatch & Timeline**, **AED Maintenance**, **Community Alerts**).
  - **AI Dispatch Co-Pilot** generates unit recommendations, field checklists, and human-reviewed community alert drafts.
  - AED maintenance edits (Operational / Needs Check / Out of Service, lithium battery & electrode pad expiry dates) immediately sync back to the public AED Map.
- **Interactive CPR & 995 First-Aid Guide (`/guide`)**
  - 5-step SRFAC-aligned D-R-S-C-AED walkthrough with animated progress bar plus quick-dial Singapore emergency hotline cards (`995`, `999`, `1777`).
- **Accessibility & Zero-Config Demo Controls**
  - Persistent top-bar **A11y Control Strip**: `Standard` / `Large` / `XL` text scaling, High Contrast mode, and Calm Motion toggle.
  - Persistent **Interactive Demo** badge with one-click **Reset** to restore `sessionStorage` data anytime.

---

## Interactive Demo Credentials

Deploy to Vercel or run locally with `VITE_DEMO_MODE=true` (enabled by default in `.env.production`) to try both portals immediately — or click **Auto-fill Demo** on `/login`:

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Citizen Volunteer** | `citizen@sgsafety.sg` | `SafetyDemo2026!` | AI hazard reporting, map pinning, incident tracking & confirmations |
| **Community Responder** | `responder@sgsafety.sg` | `ResponderDemo2026!` | Full dispatch workbench, AI briefs, AED maintenance & community alerts |

---

## Architecture & Tech Stack

- **Frontend**: Vite 6 · React 19 · TypeScript (`strict`, `noUncheckedIndexedAccess`) · Tailwind CSS v4 · React Router v7 · `lucide-react` · Leaflet
- **Dual-Mode Data Layer (`src/services/dataProvider.ts`)**:
  - **Demo Mode (`VITE_DEMO_MODE=true`)**: Uses `mockProvider.ts` backed by `sessionStorage` and tree-shakes Firebase SDK out of the production bundle.
  - **Firebase Mode (`VITE_DEMO_MODE=false`)**: Dynamically loads `firebaseProvider.ts` (Firebase Auth + Firestore) backed by `firestore.rules`, `firestore.indexes.json`, `firebase.json`, and `scripts/seed-emulator.mjs`.
- **Dual-Mode AI Co-Pilot (`src/services/aiProvider.ts`)**:
  - Works out of the box with zero API keys using deterministic Singapore clinical & public-safety rules.
  - Optional local server-side `/api/ai` proxy in `vite.config.ts` reads `GEMINI_API_KEY` (never prefixed with `VITE_`, never shipped to the browser) to enrich responses while preserving non-overridable 995/999 red-flag checks.
- **Deployment Hardening (`vercel.json`)**:
  - SPA fallback rewrites to `/index.html`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `sourcemap: false`.

---

## Local Development

```bash
# 1. Install dependencies (pnpm only allows esbuild build scripts)
pnpm install

# 2. Start local dev server (http://localhost:5173)
pnpm dev

# 3. Type-check and build for production
pnpm typecheck
pnpm build
```

### Optional: Local Firebase Emulator Mode

```bash
cp .env.example .env.local
# Set VITE_DEMO_MODE=false and VITE_USE_FIREBASE_EMULATOR=true in .env.local
pnpm emulators
pnpm seed:emulator
pnpm dev
```

### Optional: Enable Local Gemini Proxy

Add `GEMINI_API_KEY=your_server_key` to `.env.local` (without `VITE_` prefix) and restart `pnpm dev`.

---

## Deploy to Vercel

1. Click the **Deploy with Vercel** button at the top of this README or import `zijian99/sgsafety-next` in Vercel.
2. Vercel automatically detects `vercel.json` (`pnpm install --frozen-lockfile`, `pnpm build`, output `dist/`).
3. `.env.production` defaults `VITE_DEMO_MODE=true`, so visitors immediately experience the full interactive Citizen + Responder demo with zero backend setup.

---

> **Emergency Disclaimer**: SG Safety Next is an informational civic-tech application and does not replace official Singapore emergency dispatch services. In any life-threatening medical emergency, active fire, or security threat, always dial **995 (SCDF)** or **999 (SPF)** immediately.
