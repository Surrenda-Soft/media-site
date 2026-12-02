# Good Deed Day — Australia (14 December)

**Be the Light. Do Good.**  
*Where good overcomes evil and light overcomes darkness.*

A complete, responsive runnable prototype for **Good Deed Day**, a proposed Australian national day of remembrance, goodness, and unity, architected for deployment on the **Google Firebase** stack.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build & Lint

```bash
npm run build
npm run lint
```

## Implemented Pages & Features

- **Home (`/`)** — All 14 campaign sections in order, including the Bondi sunrise hero, Power of Choice comparison, Light Up Australia live preview, provisional launch details, and National Vision.
- **Media Centre (`/media`)** — Date-ordered official media releases with full-text modal, provisional Bondi launch details, coverage filters, and media enquiry links.
- **Promotion & Resources (`/resources`)** — 7-category resource library with downloadable SVG logos, campaign text packs, and one-click copyable hashtags.
- **Light Up Australia (`/light-up-australia`)** — Midnight teal coordinate-projected SVG map of Australia (including Tasmania), golden points of light scaled by participation count, Demo Mode vs Clean Slate toggle, accessible state/territory summary, and Good Deed logging form with suburb/postcode autocomplete.
- **Contact (`/contact`)** — 7 enquiry categories, conditional fields for Statements of Support and Supporting Organisations, and privacy consent.
- **Supporting Pages** — National Vision & Statement (`/vision` with Print/PDF), Privacy Policy (`/privacy`), Terms of Use (`/terms`), and Prototype CMS/Moderation Admin (`/admin`).

## Prototype vs. Production (Firebase Stage 05)

- **Prototype Mode (current):** Uses an isolated `localStorage` repository (`src/services/campaignRepository.ts`) with clearly badged illustrative demonstration data. You can switch to **Clean Slate (0)** or reset data at any time on `/light-up-australia` or `/admin`.
- **Production Mode (Firebase):** See [`docs/Architecture.md`](docs/Architecture.md) for the Google Firebase Hosting, Cloud Firestore (10 collections), Cloud Functions v2, Firebase Auth, Cloud Storage, and App Check integration plan.

## Geographic Dataset

The prototype includes a curated reference dataset of 82 Australian localities across all 8 states and territories (`src/data/australianLocations.ts`) mapped via `projectLatLng` (`src/data/australiaMapPaths.ts`). For production, import the full licensed ABS / Australia Post postcode dataset into `geographicLocations` in Firestore.
