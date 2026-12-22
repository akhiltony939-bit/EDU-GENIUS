# EDU GENIUS

**AI-Powered Adaptive Learning & Intelligent Assessment Platform**  
College Project Exhibition — Ultimate Edition

EDU GENIUS is a full-stack Learning Management System combining structured courses, server-verified assessments, smart weakness detection, personalized learning paths, gamification, and an AI-powered learning assistant and quiz generator.

---

## Key Features

- **Landing Page & Course Catalog**: Dark cinematic navy interface with curriculum previews, platform stats, interactive AI showcase, and demo student testimonials.
- **Role-Based Authentication**: Student registration, student login, administrator login, and a one-time **Initial Administrator Setup** flow (no hardcoded public admin passwords).
- **Learning Content Workspace**: Organized `Course → Chapters → Topics → Learning Materials → Quiz` with previous/next topic navigation, downloadable resources, and progress tracking.
- **AI Genius Learning Assistant**: Seven study modes (`Ask Question`, `Explain Simply`, `Step-by-Step`, `Summarize Notes`, `Practice Questions`, `Hint Only`, `Recommend Topics`) grounded in the active course, topic notes, and detected weak concepts. Falls back to a clearly labeled **Demo Mode** when `GEMINI_API_KEY` is not set.
- **AI Quiz Generator**: Educators can generate MCQ drafts by course, topic, difficulty, and count, edit every option/answer/explanation, and approve before publishing.
- **Intelligent Quiz Engine**: Timed assessments where answer keys stay exclusively on the server until submission. Every attempt is graded server-side and immediately updates analytics, recommendations, and verified points.
- **Smart Weakness Detection & Personalized Paths**: Aggregates topic-level accuracy across attempts to highlight strong concepts (≥75%) and weak areas (<50%) with actionable revision advice.
- **Administrator Console**: Full CRUD for courses, chapters, topics, materials (with validated resource uploads), quizzes, student monitoring, and attempt auditing.
- **Gamification**: Verified learning points, achievement badges, daily streaks, and a leaderboard (clearly marking sample demo accounts).

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React, Recharts
- **Backend**: Node.js, Express, Zod validation, `@google/genai` (server-side Gemini Interactions API)
- **Database**: **MongoDB Atlas** (`mongodb` driver) across 13 collections (`users`, `courses`, `enrollments`, `chapters`, `topics`, `learningMaterials`, `quizzes`, `questions`, `quizAttempts`, `learningProgress`, `recommendations`, `achievements`, `notifications`). When `MONGODB_URI` is not configured, the server automatically persists to an atomic local store (`data/edugenius-store.json`) so the app runs immediately in preview without external credentials.

---

## Environment Variables

Copy `.env.example` to `.env` (or configure secrets in your hosting platform):

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
MONGODB_URI=your_mongodb_atlas_connection_string
MONGODB_DB_NAME=edugenius
ADMIN_SETUP_PASSWORD=your_private_admin_password
```

- **`GEMINI_API_KEY`**: Enables live Gemini AI responses in the Learning Assistant and AI Quiz Generator. When omitted, both features switch to a clearly labeled Demo Mode.
- **`MONGODB_URI`**: Optional MongoDB Atlas connection string. When omitted, data persists locally inside `data/edugenius-store.json`.
- **`ADMIN_SETUP_PASSWORD`**: Optional private password for immediate admin login. When omitted, open **Sign In → Admin** to claim the initial administrator account once (the setup screen locks permanently after creation).

---

## Running Locally

```bash
npm install
npm run dev
```

The Express API and Vite frontend run together on `http://localhost:3000`.

To build and verify:

```bash
npm run lint
npm run build
```

---

## Security Architecture

- Passwords hashed with salted `crypto.scryptSync` and verified via `crypto.timingSafeEqual`.
- Signed HMAC-SHA256 `Authorization: Bearer` tokens stored strictly in React memory (no tokens in `localStorage`).
- Quiz `correctIndex` and `explanation` fields are stripped before sending questions to students and evaluated strictly on the backend.
- Strict server-side RBAC (`requireAuth` and `requireAdmin`) protects every student and administrator endpoint.
- Dynamic URLs are validated to block unsafe schemes (`javascript:`, `data:`), and uploaded files are extension-allowlisted, size-limited (2 MB), and path-confined.

---

## Demonstration Data

The initial seed creates 5 realistic courses (**Computer Networks**, **Database Management Systems**, **Operating Systems**, **Artificial Intelligence**, and **Web Development**) along with 3 clearly marked **Demo Student** profiles (`ananya.demo@edugenius.edu`, `rohan.demo@edugenius.edu`, `priya.demo@edugenius.edu`). On the **Sign In** page, click **Explore as Demo Student** to immediately preview populated weakness detection (e.g., 100% in OSI Model vs. 25% in TCP/IP Protocols).
