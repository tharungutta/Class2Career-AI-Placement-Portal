# Class to Career — AI Smart Placement & Skill-Gap Portal

**Live Website:** https://class2career-ai-placement-portal-production.up.railway.app

**Class to Career** is a full-stack campus placement and career-readiness platform built with **Java 17, Spring Boot 3, Spring Security (HttpOnly JWT + CSRF), Flyway, MySQL 8.0, React, TypeScript, Vite, and Tailwind CSS**. It connects students, recruiters, and campus placement officers in one workspace with live skill-gap matching, ATS resume gating, proctored skill verifications, AI-generated deadline preparation roadmaps, and campus drive scheduling.

---

## Key Features

### Student Workspace
- **Skill-Gap Matching & Recommendations**: Compares verified student skills against every published job's requirements, highlights matched vs. missing skills, and evaluates academic eligibility (CGPA, branch, graduation year) separately.
- **ATS Resume Checker (>80% Gatekeeper) & Preview**: Parses uploaded PDF/Word resumes, scores ATS compatibility with section breakdowns and improvement tips, lets students preview their resume inline before submitting, and enforces the >80% ATS threshold for job applications.
- **20-MCQ Proctored Skill Verification**:
  - Randomized, non-repeating 20-question quizzes per catalog skill (`>= 75%` passing score) with 40 unique questions per skill.
  - Full-screen exam mode with live webcam monitoring, dynamic voice-level microphone meter, 10-minute auto-submit countdown, 1–20 interactive Question Navigator (`Answered`, `Marked for Review`, `Unanswered`), keyboard shortcuts (`1–4`, `←/→`, `R`), and past-attempt history with learning resource links.
- **Gemini AI Deadline Preparation Roadmap**: Generates role-specific, skill-tailored study timetables scaled to the job's deadline (or custom sprint/deep-mastery horizons) with persistent progress tracking.
- **Missed Opportunities Archive**: Dedicated sidebar section listing closed-deadline roles separately from active **Opportunities** so students can still inspect skill gaps and prepare for upcoming cohorts.
- **Interactive Job Tracker & Notification Bell**:
  - Switchable List (green vertical milestone timeline with recruiter feedback notes) and Table views showing upcoming drive links.
  - Unread notification bell for status updates and scheduled drives, plus `< 24h` deadline/drive alerts and optional desktop browser reminders.
- **Drive Calendar & Calendar Export**: Filter drives (`All drives` vs. `My applied roles only`), export directly to **Google Calendar**, or download `.ics` calendar invites.

### Recruiter & Placement Officer Portals
- **Recruiter Management**: Publish and manage internship/full-time postings, inspect candidate skill match + eligibility + resumes, filter by status, bulk-update candidates (`Shortlisted`, `Selected`, `Rejected`) with feedback notes, and export candidate lists to **CSV**.
- **Placement Drive Scheduler**: Schedule technical assessments and interview drives directly visible to eligible students.
- **Admin Analytics Dashboard**: Campus-wide funnel metrics, hiring trends, common missing skills charts, and verified company directory.

### Security, Performance & Accessibility
- **Authentication & Session Control**: Email/password sign-in, **Google Sign-In**, HttpOnly JWT cookies with CSRF protection, and a **2-minute** sliding inactivity timeout across tab close/reopen.
- **Fast Startup & UX**: Route-based code splitting, gzip compression, immutable asset caching, custom **404 page**, and a creative bouncing-dots **Class to Career** loader triggered only on loads over 1 second.
- **Accessibility**: Keyboard skip-to-content link, semantic landmarks with a single `<h1>` per page, color-independent icons/`aria-label` cues, `prefers-reduced-motion` support, and keyboard shortcuts in exams.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Motion, Recharts, Lucide Icons
- **Backend**: Java 17, Spring Boot 3.4, Spring Security, Spring Data JPA, Flyway, Apache PDFBox
- **Database & Containerization**: MySQL 8.0, Multi-stage Docker, Docker Compose

---

## How to Clone & Run Locally

### Option 1: Run Everything with Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```
2. **Create your local environment file**
   ```bash
   cp .env.example .env
   ```
   Open `.env` and fill in your own local configuration values (database password, JWT secret, optional Gemini key, and optional Google Client ID).
3. **Start MySQL and the App container**
   ```bash
   docker compose up --build -d
   ```
4. Open `http://localhost:8080` in your browser.

---

### Option 2: Run Manually (Java 17+ & Node.js 20+)

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```
2. **Configure environment variables**
   - Copy `.env.example` to `.env` and set your own local database credentials, JWT signing secret, and optional AI/OAuth keys.
   - Ensure a local MySQL 8.0 instance is running with the configured database schema created.
3. **Build & start the backend**
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
   *(On Windows PowerShell, use `.\mvnw.cmd spring-boot:run`.)*
4. **Start the frontend development server** (in a new terminal)
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Open the local Vite URL printed in your terminal (or package frontend assets into the backend for single-port serving).

---

## Project Structure

```text
├── backend/         # Spring Boot backend, Flyway migrations, REST controllers & tests
├── frontend/        # React + TypeScript + Vite SPA
├── scripts/         # Helper build & startup scripts
├── Dockerfile       # Multi-stage cross-platform container build
├── docker-compose.yml
├── railway.toml     # Railway deployment configuration
└── .env.example     # Environment variable template (no real secrets included)
```

---

## Credits & License Notices

- **Unslop** (`https://github.com/heydamir/unslop`) — CC BY 4.0
- **Magic UI**, **Motion Primitives**, **21st.dev**, **Aceternity UI**, **React Bits** — MIT License patterns adapted locally
