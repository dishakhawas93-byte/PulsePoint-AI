# PulsePoint AI 🚀
### Community Hero – Hyper-Local Problem Solver Track Submission

PulsePoint AI is a production-ready, full-stack AI-powered community problem-solving agent designed to empower citizens to report, analyze, and resolve hyper-local public hazards (potholes, broken streetlights, waterlogging, garbage accumulation, public safety hazards).

Leveraging **Google Gemini 3.5**, the application acts as an autonomous civic champion: it doesn't just display a list of problems—it conducts deep, multi-step risk assessments, calculates localized impact metrics, lists step-by-step remediation roadmaps, and drafts highly professional, bilingual (English and Hindi) municipal complaints ready for submission to government departments.

---

## 📐 System Architecture Diagram

```text
       ┌────────────────────────────────────────────────────────┐
       │                   CITIZEN CLIENT                       │
       │  (React 19 + Vite 6 + Tailwind CSS 4 + Lucide Icons)   │
       └───────────┬────────────────────────────────┬───────────┘
                   │                                │
        (REST APIs: JSON Payloads)         (Direct Auth Connection)
                   │                                │
                   ▼                                ▼
       ┌───────────────────────────┐    ┌───────────────────────┐
       │    EXPRESS API SERVER     │    │   FIREBASE SERVICES   │
       │ (Node.js full-stack host) │    │  (Auth, Firestore*)   │
       └───────────┬───────────────┘    └───────────────────────┘
                   │
         (Secure SDK Proxy with User-Agent)
                   │
                   ▼
       ┌───────────────────────────┐
       │   GOOGLE GEMINI ENGINE    │
       │    (gemini-3.5-flash)     │
       └───────────────────────────┘
```

---

## 🧠 The Agentic Reasoning Workflow

PulsePoint AI operates as an autonomous agent conducting 5 specific analytical milestones:

1. **Pixel Buffer Extraction**: Receives uploaded image bytes, analyzing density and color features.
2. **Hazard Classification**: Maps the visual signature to standardized categories (e.g., *Potholes & Road Damage*, *Broken Streetlight*, *Garbage & Sanitation*).
3. **Public Risk & Impact Quantification**: Computes a **Community Impact Score (1-100)** and a **Priority Index (1-10)** based on pedestrian/motorist risk, dark environment vulnerability, and physical severity.
4. **Municipal Cell Routing**: Assigns the issue to the precise municipal agency responsible (e.g., *Public Works Department Roads Cell*, *City Electricity Distribution Board*).
5. **Bilingual Complaint Generation**: Generates official complaint emails in flawless **English** and **Hindi Devnagari script** ready to copy and send.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, Lucide React, Motion
- **Backend**: Node.js, Express, tsx, esbuild
- **AI Core**: `@google/genai` TypeScript SDK (utilizing `gemini-3.5-flash` for high-speed, cost-free analysis)
- **Durable Storage**: File-based persistent JSON Database (`/data/reports.json`) to keep records resilient across server reboots. Supported integration for Google Cloud Firestore.

---

## ⚡ Setup & Local Execution

### 1. Configure Secrets
Create a `.env` file (or populate your environment variables) with:
```env
GEMINI_API_KEY="YOUR_GOOGLE_AI_STUDIO_API_KEY"
APP_URL="http://localhost:3000"
```

### 2. Install & Start Development Server
The application runs as a custom Express full-stack server proxying Vite:
```bash
# Install dependencies
npm install

# Start the full-stack server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the live dashboard.

---

## 🚀 Cloud Production Deployment

### 1. Deploy the Backend to Google Cloud Run
Compile the backend TypeScript using `esbuild` into a single, optimized CJS bundle, and launch:
```bash
# Build the production assets
npm run build

# Deploy to Cloud Run (automatically containerized via Google Cloud Buildpacks)
gcloud run deploy pulsepoint-api \
  --source . \
  --port 3000 \
  --set-env-vars GEMINI_API_KEY="your_api_key_here" \
  --allow-unauthenticated
```

### 2. Deploy the Frontend to Firebase Hosting
Deploy the compiled client static assets to Firebase's global CDN:
```bash
# Initialize Firebase CLI
firebase init hosting

# Deploy static build files in the /dist folder
firebase deploy --only hosting
```

---

*PulsePoint AI - Bridging the gap between active civic engagement and cutting-edge artificial intelligence.*
