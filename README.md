# Esports Command Center

**Esports Command Center** is a full-stack social media management, conversational Hindi AI script generation, video production tracking, and content scheduling platform built for an Indian esports organization covering competitive **Mobile** (`BGMI`, `Free Fire MAX`), **PC** (`Valorant`, `Counter-Strike 2`), and **Console** (`EA Sports FC 26`, `Tekken 8`) titles.

---

## Core Modules

1. **Dashboard**
   - Real-time KPI summary: Total Content Produced, Published Posts, Pending Posts, and Approved Video Masters.
   - Upcoming Content Calendar schedule overview (IST broadcast windows).
   - Live Studio Activity feed and quick links to link scripts to video production.

2. **Indian Esports News Research**
   - Category filters across **All**, **Mobile**, **PC**, and **Console** games.
   - Server-side **Google Search Grounding** powered by the Gemini API (`/api/news/search`) to verify real Indian esports news topics, tournament announcements, and source URLs.
   - Curated official ecosystem reference portals (Krafton India Esports, NODWIN Gaming / Riot Games South Asia, Skyesports, ESFI) with publication dates and 1-click handoff to the Hindi Script Generator.
   - Strict factual guardrail: never invents news, roster moves, or tournament statistics.

3. **AI Hindi Script Generator**
   - Generates short-form video scripts in **natural conversational Hindi** while keeping game titles, player IGNs, and competitive gaming terminology (`clutch`, `IGL`, `zone rotation`, `third-party`, `spike plant`, `eco round`, `1v3`, `crosshair placement`) in English.
   - Supports **Instagram Reel** and **YouTube Shorts** formats across **15s**, **30s**, **45s**, and **60s** durations.
   - Structured output: Opening Hook (0–3s), Hindi Voiceover, Timestamped Scene Directions, Hindi/Hinglish Social Caption, and Hashtags.
   - Full editor with validation, instant Hindi template drafting, and saved scripts library.

4. **Video Production Manager**
   - Register and organize master video cuts (`.mp4` / `.mov`) and associate them directly with saved Hindi scripts.
   - Store broadcast thumbnails, Hindi captions, hashtags, and assigned editors.
   - Track and advance post-production stages: `Scripting` → `Voiceover Recorded` → `Editing` → `Ready for Review` → `Approved`.

5. **Content Calendar**
   - Schedule posts across dates (`YYYY-MM-DD`) and IST time slots (`HH:MM`).
   - Filter upcoming and published content by platform (`Instagram Reel`, `YouTube Shorts`) and queue status (`Queued`, `Draft`, `Published`).

6. **Publishing Manager**
   - Live connection verification (`/api/integrations/status`) for **Meta Instagram Graph API v21.0** and **YouTube Data API v3**.
   - Never simulates fake publishing: when official OAuth tokens are not configured in server secrets, publishing halts cleanly and marks items as `Awaiting API Credentials`.
   - Includes 1-click **Copy Ready Package** so social media managers can copy the formatted Hindi caption, hashtags, and video file name immediately.

7. **Analytics**
   - Transparent API telemetry showing connection states for Instagram Reels Insights and YouTube Shorts Analytics without inventing vanity metrics.
   - Real, verified internal studio velocity metrics computed from saved Hindi scripts, video cuts, and scheduled posts.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js, Express (`server.ts` with Vite middleware in development)
- **AI Engine:** `@google/genai` SDK (`gemini-4-hydrogen`) running strictly server-side with structured JSON schemas and Google Search grounding
- **Database & Auth:** Firebase Authentication (Google Sign-In) & Cloud Firestore (Enterprise Edition) with hardened zero-trust security rules (`firestore.rules`) and local storage fallback
- **Testing:** Node.js built-in test runner (`node:test` + `tsx --test`)

---

## Environment Variables (`.env`)

Copy `.env.example` to `.env` (or configure secrets in the **AI Studio Settings > Secrets** panel):

```env
# Required for server-side Gemini AI Script Generator & Google Search Grounded News Research
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

# Hosted Application URL
APP_URL="http://localhost:3000"

# Optional: Official Social Media Publishing & Analytics API Credentials
INSTAGRAM_BUSINESS_ACCOUNT_ID=""
INSTAGRAM_ACCESS_TOKEN=""
YOUTUBE_CHANNEL_ID=""
YOUTUBE_OAUTH_ACCESS_TOKEN=""
```

---

## Local Development & Scripts

```bash
# 1. Install dependencies
npm install

# 2. Start the full-stack Express + Vite development server on port 3000
npm run dev

# 3. Run unit and security rule invariant tests
npx --yes tsx --test src/utils/esportsDomain.test.ts firestore.rules.test.ts

# 4. Type-check and lint Firestore security rules
npm run lint
npx eslint firestore.rules

# 5. Build for production
npm run build
```

---

## Project Structure

```text
├── server.ts                         # Full-stack Express server & Gemini API routes
├── firebase-blueprint.json           # Data model & collection schema blueprint
├── firestore.rules                   # Hardened Firestore security rules
├── firestore.rules.test.ts           # Security rule invariant & Dirty Dozen payload tests
├── security_spec.md                  # Phase 0 security specification
├── src/
│   ├── App.tsx                       # Main workspace shell, Firebase sync, and routing
│   ├── lib/
│   │   └── firebase.ts               # Firebase Auth/Firestore init & structured error handler
│   ├── utils/
│   │   ├── esportsDomain.ts          # Domain types, validators, KPI calculators, Hindi templates
│   │   ├── esportsDomain.test.ts     # Unit test suite
│   │   └── seedData.ts               # Initial Indian esports Hindi scripts, videos, & verified sources
│   └── components/
│       ├── DashboardModule.tsx       # KPI overview, calendar table, and activity feed
│       ├── NewsResearchModule.tsx    # Grounded Indian esports news search & category filters
│       ├── ScriptGeneratorModule.tsx # 15s/30s/45s/60s conversational Hindi script generator
│       ├── VideoProductionModule.tsx # Video asset registry, script linking, and stage tracking
│       ├── ContentCalendarModule.tsx # IST post scheduling and timeline filtering
│       ├── PublishingAnalyticsModule.tsx # Official API queue & verified studio analytics
│       ├── ResilientImage.tsx        # Zero-broken-image component with styled fallback
│       └── ErrorBoundary.tsx         # Runtime & Firestore error boundary
```
