# AI-Powered Email Threat Detection, GeoLocation and Forensic Intelligence Platform

A hackathon prototype built for **Problem Statement 7 (`P7.pdf`)**. It ingests raw RFC 5322 emails (`.eml` upload, pasted raw text, or 4 built-in benchmark scenarios), parses headers and authentication records, runs heuristic threat/BEC analysis, estimates originating relay infrastructure location, visualizes findings on an analyst dashboard, and generates a printable forensic investigation report.

---

## Technology Stack

- **Backend:** Node.js (Express 4, ESM JavaScript), `mailparser`, `multer`, `cors`, `dotenv`
- **Analysis Engine:** Python 3 heuristic/NLP rule engine (`backend/ai_engine.py`, standard library only) with a JavaScript fallback (`backend/src/services/pythonThreatBridge.js`)
  - Includes a bundled Windows embeddable Python 3.12.8 runtime (`backend/python_runtime/`, ~21.38 MB; PSF license preserved in `backend/python_runtime/LICENSE.txt`). On systems without it, the bridge falls back to `python` on `PATH`.
- **Frontend:** React 19, Vite 8, Tailwind CSS 3, Leaflet 1.9.4 (OpenStreetMap tiles), `lucide-react`
- **Database:** MongoDB via Mongoose 8 with automatic **local in-memory fallback** (`LOCAL_IN_MEMORY_FALLBACK`) when MongoDB is unavailable

---

## Prerequisites

- **Node.js** 18+ (tested with `v20.20.2`) and **npm** (tested with `10.8.2`)
- **Python 3** (optional on Windows because `backend/python_runtime/python.exe` is bundled; on Linux/macOS, ensure `python` resolves to Python 3 on `PATH`)
- **MongoDB** (optional — the backend automatically falls back to an in-memory store if MongoDB is not running)

---

## Installation & Running Locally

### 1. Install Dependencies

Open a terminal in the repository root and install packages for both services:

```powershell
cd backend
npm ci

cd ..\frontend
npm ci
```

### 2. Optional Environment Configuration (`backend/.env`)

No `.env` file or external API keys are required to run the platform locally. If you want to customize the server port or connect to MongoDB, create `backend/.env` with only the variables read by the backend:

```env
# Optional: Server Port (default: 5000)
PORT=5000

# Optional: MongoDB Connection URI (default: mongodb://127.0.0.1:27017/email_threat_forensics)
MONGODB_URI=mongodb://127.0.0.1:27017/email_threat_forensics
```

> Do not commit `.env` files to Git; `backend/.env` and `.env*` are excluded by `.gitignore`.

### 3. Start the Backend

```powershell
cd backend
npm run dev
```

- Runs on `http://localhost:5000` (health endpoint: `http://localhost:5000/api/health`).
- Automatically invokes `backend/ai_engine.py` via `backend/python_runtime/python.exe` (Windows) or system `python`, falling back to the JS engine if Python fails.
- Connects to MongoDB if available, or switches automatically to `LOCAL_IN_MEMORY_FALLBACK`.

### 4. Start the Frontend

In a second terminal:

```powershell
cd frontend
npm run dev
```

- Runs on `http://localhost:5173/`.
- For production build verification: `npm run build` in `frontend/`.

---

## Implemented Features

1. **Email Ingestion & Hashing (`backend/src/services/emailParser.js`):**
   - Parses raw emails via `mailparser` from 4 built-in sample scenarios, uploaded `.eml`/`.txt`/`.msg` files, or pasted raw RFC 5322 text.
   - Extracts headers, `Received` chains, URLs, attachments (flags risky extensions/executable MIME types), and computes SHA-256 and MD5 hashes of the raw message and attachments.
2. **Heuristic Threat & BEC Analysis (`backend/ai_engine.py`):**
   - Rule-based regex detection for urgency/coercion tactics, Business Email Compromise (wire transfers, bank detail changes, overdue invoices, gift cards), credential harvesting cues, and executive display-name spoofing over free webmail.
   - Lookalike domain checks (combosquatting, Levenshtein distance ≤ 2 typosquatting, numeric/character homoglyph substitution) against a built-in list of target brands.
3. **Header Forensics & Protocol Parsing (`headerForensics.js`, `authAnalysis.js`):**
   - Reconstructs bottom-up SMTP relay hops, transit delays, earliest non-private public IP, `Return-Path`/`Reply-To` mismatches, and `Message-ID` anomalies.
   - Parses existing `Received-SPF`, `Authentication-Results`, and `DKIM-Signature` headers to summarize SPF, DKIM, and DMARC status and alignment.
4. **Origin Geolocation & Heuristic Domain Info (`geoIpIntel.js`):**
   - Checks a built-in offline dataset of 6 demo IPs first, then attempts an unauthenticated lookup to `http://ip-api.com/json/{ip}` (1.2s timeout), then falls back to deterministic byte-derived coordinates if offline.
   - Categorizes relay infrastructure (`CORPORATE`, `CLOUD_HOSTING`, `VPN_PROXY`, `TOR_EXIT`, `RESIDENTIAL`, `UNKNOWN`) and computes heuristic domain reputation/age estimates.
5. **Risk Scoring & Correlation View (`riskEngine.js`, `graphEngine.js`):**
   - Weighted heuristic Fraud Risk Score (0–100) and Attribution Confidence Score (0–100).
   - Builds an entity relationship view (email, sender, domain, IP, hosting provider, URLs, attachments) and attaches a static demo campaign label (`Shadow-Infiltrator`) when fraud level is `HIGH` or `CRITICAL`.
6. **Analyst Dashboard & Printable Report (`frontend/src/`):**
   - Executive risk/confidence meters, relay route timeline, interactive Leaflet map (standard OpenStreetMap light tiles), inspection tabs (Auth, NLP, IOCs with JSON/CSV clipboard copy, searchable Raw Headers, Chain of Custody), searchable Saved Cases modal, PII masking toggle (masks email addresses in the Protocol Authentication alignment view), and a printable forensic dossier modeled after ISO/IEC 27037 concepts.

---

## Known Limitations

- **Rule-based detection (not trained ML):** `ai_engine.py` uses deterministic regex patterns and string-similarity heuristics; it does not include a trained machine-learning or LLM classifier.
- **No external threat-intel API integrations:** Keys such as AbuseIPDB, VirusTotal, and IPinfo are **not** implemented in the codebase. Only the unauthenticated `ip-api.com` HTTP endpoint is attempted when online (with offline fallback).
- **No live DNS / WHOIS / cryptographic verification:**
  - SPF, DKIM, and DMARC statuses are parsed from the email's existing headers rather than verified live against DNS records or cryptographic keys.
  - If an email contains `dkim=fail` in `Authentication-Results` without a `DKIM-Signature` header (e.g., `sample_m365_phishing`), the parser currently reports `DKIM: NONE`.
  - Domain age, registrar, and MX/NS values in `analyzeDomainIntel()` are simulated heuristics, not live WHOIS/DNS lookups.
- **Static campaign clustering:** High/Critical emails are assigned to a hardcoded demonstration cluster (`Shadow-Infiltrator`) rather than correlated dynamically across historical database records.
- **Subdomain lookalike limitation:** `detect_lookalike_domain()` inspects the leftmost DNS label (`split('.')[0]`), so spoofed brand names inside deeper labels (e.g., `login.paypa1-secure.xyz`) may not be flagged.
- **Non-persistent fallback storage:** Without MongoDB running, `LOCAL_IN_MEMORY_FALLBACK` clears all saved cases when the backend restarts.
- **Compliance & privacy scope:** Report formatting and hashing are *modeled on* evidence-handling concepts (ISO/IEC 27037) and are **not** independently certified legal/forensic compliance or GDPR compliance. The PII toggle currently masks email addresses only in the Protocol Authentication alignment panel, not in the raw headers, email body, or printable report modal.
- **Network-dependent UI assets:** OpenStreetMap map tiles, Google Fonts, and Leaflet CSS load from external CDNs in the browser.
- **Bundled runtime is Windows-only:** `backend/python_runtime/` contains Windows x64 binaries (~21.38 MB, Python 3.12.8). Non-Windows environments require Python 3 on `PATH` as `python`.
- **Legal/forensic note:** IP geolocation estimates the location of mail transfer infrastructure (relay/proxy/hosting server), not the verified physical location of the human sender.

---

## Deployment (Render Docker Backend + Vercel Frontend)

### Backend on Render (Docker)
- **Root Directory:** `backend`
- **Environment / Runtime:** `Docker` (uses [`backend/Dockerfile`](backend/Dockerfile) and [`backend/.dockerignore`](backend/.dockerignore))
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `PUBLIC_DEMO_MODE=true` *(recommended for public demos — prevents user-uploaded/raw emails from being stored in or exposed via shared `/api/cases` endpoints while still returning full analysis directly to the caller)*
  - `CORS_ORIGIN=https://<your-vercel-app>.vercel.app` *(comma-separated allowlist; omit locally to allow all origins)*
  - `MONGODB_URI=` *(optional; omit to use the built-in `LOCAL_IN_MEMORY_FALLBACK` store)*
  - `PYTHON_BIN=python3` *(already set in the Dockerfile)*
- Note: Render injects `PORT` automatically, and the backend binds to `0.0.0.0`. On Windows local runs, `pythonThreatBridge.js` still prefers `backend/python_runtime/python.exe`; on Linux/Docker, it uses `python3`.

### Frontend on Vercel
- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:**
  - `VITE_API_URL=https://<your-render-service>.onrender.com` *(accepts either the service origin or `/api`-suffixed URL; leave unset locally to use the Vite `/api` proxy)*

### Public Demo Privacy Note
There is no user authentication layer in this hackathon prototype. Always enable `PUBLIC_DEMO_MODE=true` and configure `CORS_ORIGIN` on publicly hosted deployments so uploaded `.eml` files and pasted raw emails are never saved to shared case history. Do **not** upload sensitive or confidential real emails to a public demo instance.

---

## API Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server health, active engine, and MongoDB/fallback mode |
| `GET` | `/api/samples` | List the 4 built-in sample email scenarios |
| `POST` | `/api/analyze/sample/:id` | Analyze a built-in sample scenario |
| `POST` | `/api/analyze/upload` | Upload and analyze a `.eml` file (`multipart/form-data`, field `file`) |
| `POST` | `/api/analyze/raw` | Analyze pasted raw email text (`{ rawContent, fileName, analyst }`) |
| `GET` | `/api/cases` | List stored cases (up to 50 when using MongoDB) |
| `GET` | `/api/cases/:id` | Retrieve a single case by `caseId` |

---

## Attribution & Third-Party Licenses

- **Problem Statement:** Designed for Hackathon Problem Statement 7 (`P7.pdf`, included in the repository root).
- **Bundled Python Runtime:** Python 3.12.8 for Windows is distributed under the Python Software Foundation (PSF) License; see [`backend/python_runtime/LICENSE.txt`](backend/python_runtime/LICENSE.txt).
- **Map Tiles:** Map rendering uses [OpenStreetMap](https://www.openstreetmap.org/copyright) tiles (`© OpenStreetMap contributors`) via [Leaflet](https://leafletjs.com/).
- **npm Dependencies:** Licensed under their respective open-source licenses as specified in `backend/package.json` and `frontend/package.json`.
