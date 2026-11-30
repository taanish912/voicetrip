# VoiceTrip

**One voice. Every way to move.**

VoiceTrip is a voice-first mobility copilot prototype for Indian commuters. A user describes a journey in natural language; VoiceTrip extracts the origin, destination, arrival deadline and budget, compares transport options, and supports follow-up refinements such as “show me something cheaper” or “avoid too much walking.”

Built for the **Scaler × Wispr Flow — India Runs on Voice, Round 2** challenge.

## What this prototype demonstrates

- Voice-first journey requests using the browser Web Speech API, with a text-entry fallback.
- Deterministic intent parsing and context retention without a paid AI key.
- Comparison of four multimodal transport choices for the Bengaluru pilot corridor.
- Route ranking for best value, fastest, cheapest and least walking.
- A schematic route preview, segment/fare breakdown and journey summary.
- A local travel log that users update explicitly after completing a trip.
- A profile, selectable voice-language options and browser-based location handling.

## Prototype limitations — please read

This is a working prototype, not a live transport marketplace. The supplied route dataset is limited to **Koramangala, Bengaluru → Kempegowda International Airport**. The four route options, fares, travel durations, transfer details and departure times are illustrative estimates; they are not live provider quotes, verified transit schedules, traffic predictions or availability. The map is a schematic visualisation, not a geographically accurate map or turn-by-turn navigation. Provider booking, ticket issuance, payment collection and cancellation are **not connected**. The “Mark trip as completed” action is a user-confirmed local travel-log entry; it does not imply a booking.

The core walkthrough is most reliable in **English**. Hindi, Kannada and Tamil options are present, but speech-recognition quality varies by browser, device, language pack and network. The text fallback is available when recognition is inconsistent.

## Run locally

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use Chrome and allow microphone/location permissions when prompted. The app starts without a `.env` file or any secret key.

For a production-mode local check:

```bash
npm run build
npm start
```

The app listens on port `3000`. The health endpoint is `GET /api/chat`.

## Run with Docker Compose

Docker and the Compose plugin are required. From the repository root:

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000). Compose publishes `3000:3000` and the container binds to `0.0.0.0`. No `.env` file is required.

## Environment variables

Copy `.env.example` only if you want to configure the optional enhancement:

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
|---|---:|---|
| `ANTHROPIC_API_KEY` | No | Optional Claude-based language enhancement. The deterministic journey-planning flow works without it. |

Do not commit `.env`, `.env.local`, API keys, provider credentials or deployment tokens. The repository ignores local environment files; `.env.example` contains placeholders only.

## Technology

- Next.js 16 App Router, React 19 and TypeScript
- Tailwind CSS 4
- Browser Web Speech API for speech recognition and synthesis
- Deterministic multilingual intent parser and route-ranking logic
- Zustand for shared trip, profile and travel-log state
- SVG route visualisation and custom VoiceTrip brand assets
- Docker multi-stage production image using Next.js standalone output

## Project structure

```text
app/                     Next.js application and API routes
  api/chat/              Intent parsing and route recommendation endpoint
  api/location/reverse/  Reverse-geocoding proxy
components/              Navigation, route cards, map and shared visuals
components/screens/      Home, Listen, Routes, Map, Profile, History, Journey
lib/                     Intent parser, demo journeys, route planner, voice hook
store/                   Shared Zustand application state
public/brand/             VoiceTrip logo and symbol assets
Dockerfile                Multi-stage production container
docker-compose.yml        One-command local container startup
.env.example              Optional environment placeholder
```

The application contains more than 300 lines of project-authored application code across `app/`, `components/`, `lib/` and `store/`.

## Demo walkthrough

See [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) for the recommended three-minute judging flow, sample prompts and a concise statement of limitations.

---

**VoiceTrip — One voice. Every way to move.**
