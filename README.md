# PlacementPath — Smart Placement & Internship Portal with Skill-Gap Tracker

PlacementPath is a full-stack campus placement portal built with **Java 17, Spring Boot 3, Spring Security (HttpOnly JWT + CSRF), Flyway, MySQL 8.0, React, TypeScript, Vite, and Tailwind CSS**.

Its signature feature is a deterministic, MySQL-backed **Skill-Gap Tracker**: every opening specifies required skills from a shared catalog, computes a live skill-match score against the student's profile, evaluates employer-configured academic eligibility rules separately, and builds an actionable missing-skill learning roadmap with persistent task completion.

---

## Monorepo Structure

```text
smart-placement-portal/
├── .agents/skills/unslop/     # Project-local Unslop UI review skill (CC BY 4.0)
├── backend/                   # Spring Boot 3 + JPA + Flyway + MySQL + JUnit 5
├── frontend/                  # React + TypeScript + Vite + Tailwind + Motion + Recharts
├── scripts/                   # Windows PowerShell, SQL setup, and Replit build/start scripts
├── .env.example               # Required & demo environment variables
├── docker-compose.yml         # Optional local MySQL 8.0 container
├── .replit / replit.nix       # Replit workspace & deployment configuration
└── README.md
```

---

## Local Setup on Windows 11 (PowerShell, MySQL 8.0+, IntelliJ IDEA)

### 1. Create the MySQL database and application user

Run `scripts/setup-mysql.sql` in MySQL Workbench or PowerShell (enter your MySQL root password when prompted):

```powershell
mysql -u root -p < .\scripts\setup-mysql.sql
```

Or execute directly in MySQL:

```sql
CREATE DATABASE IF NOT EXISTS placement_path CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'placement_user'@'localhost' IDENTIFIED BY 'PlacementPath!2026';
CREATE USER IF NOT EXISTS 'placement_user'@'127.0.0.1' IDENTIFIED BY 'PlacementPath!2026';
GRANT ALL PRIVILEGES ON placement_path.* TO 'placement_user'@'localhost';
GRANT ALL PRIVILEGES ON placement_path.* TO 'placement_user'@'127.0.0.1';
FLUSH PRIVILEGES;
```

*(Optional Docker alternative: `docker compose up -d` starts MySQL 8.0 on port `3306` with `placement_path` pre-created.)*

### 2. Set environment variables in PowerShell

```powershell
$env:DB_URL = "jdbc:mysql://127.0.0.1:3306/placement_path?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USERNAME = "placement_user"
$env:DB_PASSWORD = "PlacementPath!2026"
$env:JWT_SECRET = "replace-with-a-64-char-random-signing-secret-for-local-dev-only"
$env:SPRING_PROFILES_ACTIVE = "demo"
$env:DEMO_STUDENT_PASSWORD = "DemoStudent!2026"
$env:DEMO_RECRUITER_PASSWORD = "DemoRecruiter!2026"
$env:DEMO_SECOND_RECRUITER_PASSWORD = "DemoRecruiter2!2026"
$env:DEMO_ADMIN_PASSWORD = "DemoAdmin!2026"
```

### 3. Run backend tests and start Spring Boot

In PowerShell (or import `backend/pom.xml` in IntelliJ IDEA and set the same environment variables in the Run Configuration for `com.placementportal.PlacementPortalApplication`):

```powershell
cd backend
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

Flyway automatically runs `V1__init_schema.sql`, `V2__seed_skills_and_resources.sql`, and `V3__placement_drives.sql`. When `SPRING_PROFILES_ACTIVE=demo` is set, `DemoDataInitializer` seeds fictional demo accounts, companies, postings, and an initial drive.

### 4. Start Vite in development (or build single-origin bundle)

Development mode (Vite proxies `/api` to `http://localhost:8080`):

```powershell
cd frontend
npm install
npm run dev
```

Single-origin production package (serves built React app + API together from Spring Boot on port `8080`):

```powershell
.\scripts\build.ps1
.\scripts\start-prod.ps1
```

---

## Replit Deployment Setup

1. Import this repository into Replit (`.replit` and `replit.nix` are preconfigured).
2. Provision a reachable external MySQL 8.0+ database (for example, Aiven, Railway, PlanetScale-compatible MySQL, or AWS RDS).
3. Add the following **Replit Secrets**:
   - `DB_URL` (`jdbc:mysql://<host>:<port>/placement_path?useSSL=true&serverTimezone=UTC`)
   - `DB_USERNAME`
   - `DB_PASSWORD`
   - `JWT_SECRET` (64+ random characters)
   - `COOKIE_SECURE=true`
   - `SPRING_PROFILES_ACTIVE=demo` (optional for demo seeding) and demo password secrets if enabled.
4. Build command: `bash scripts/build-replit.sh`
5. Start command: `bash scripts/start-replit.sh` (binds `0.0.0.0` on Replit's injected `PORT`).

---

## REST API Reference

| Group | Endpoints | Access |
| --- | --- | --- |
| Auth | `GET /api/auth/csrf`, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | Public / Authenticated |
| Skills | `GET /api/skills` | Public |
| Student | `GET /api/students/me`, `PUT /api/students/me`, `PUT /api/students/me/skills`, `GET /api/students/me/recommendations`, `PUT /api/students/me/roadmap-progress` | `STUDENT` |
| Postings | `GET /api/postings`, `GET /api/postings/{id}`, `POST /api/postings/{id}/apply` | Public read / `STUDENT` apply |
| Applications | `GET /api/applications/me` | `STUDENT` |
| Recruiter | `GET/PUT /api/recruiter/company`, `GET/POST /api/recruiter/postings`, `PUT /api/recruiter/postings/{id}`, `POST .../publish`, `POST .../close`, `GET .../applicants`, `PATCH /api/recruiter/applications/{id}/status`, `GET/POST/DELETE /api/recruiter/drives` | `RECRUITER` (owner-enforced) |
| Admin | `GET /api/admin/dashboard` | `ADMIN` |
| Directory & Drives | `GET /api/companies`, `GET /api/drives` | Public companies / Authenticated drives |

---

## Hackathon Demo Walkthrough

1. **Demo accounts** (active when `SPRING_PROFILES_ACTIVE=demo`; passwords configured via environment variables in `.env.example`):
   - Recruiter 1: `priya.recruiter@placementpath.demo` (Northstar Systems)
   - Recruiter 2: `vikram.recruiter@placementpath.demo` (Kestrel FinTech)
   - Student: `aarav.student@placementpath.demo` (starts with `Java` and `MySQL`, CGPA `8.45`)
   - Placement Officer: `officer.admin@placementpath.demo`
2. **Recruiter publishes role**: Sign in as Priya, create & publish **Java Developer Internship** requiring **Java, Spring Boot, MySQL, Git** with optional eligibility (min CGPA `7.50`, Computer Science, 2026).
3. **50% match & roadmap**: Sign in as Aarav, open **Java Developer Internship**. See `50%` (`2/4 matched`) and the roadmap for **Spring Boot** and **Git**. Complete a practice task and reload the page to verify persistence.
4. **75% match**: Go to **Profile & skills**, add **Spring Boot**, save, and return to the internship to see the score update to `75%` (`3/4 matched`).
5. **Apply & duplicate guard**: Submit an application (`APPLIED`); attempting a second submission returns HTTP `409 Conflict`.
6. **Shortlist & ownership check**: Priya shortlists Aarav (recorded with timestamp in status history). Vikram cannot view or update Priya's posting or applicants (`403 Forbidden`).
7. **Placement officer view**: Sign in as `officer.admin@placementpath.demo` to verify live counts (`publishedOpenings`, `totalApplications`, `shortlistedCount`), common missing skills (`Git` counted once per application), company directory, and drive calendar.

---

## Credits & License Notices

- **Unslop** (`https://github.com/heydamir/unslop`) by Damir Sokolovsky — CC BY 4.0, stored locally in `.agents/skills/unslop/`.
- **Magic UI** (`https://magicui.design`) — MIT License; `AnimatedCircularProgressBar` adapted for the backend skill-match gauge.
- **Motion Primitives** (`https://motion-primitives.com`) — MIT License; accessible `ConfirmDialog` pattern with focus management, Escape dismissal, and reduced motion.
- **21st.dev** (`https://21st.dev`) — MIT License; faceted `OpportunityFilterBar` toolbar adapted for opportunity filtering.
- **Aceternity UI** (`https://ui.aceternity.com`) — MIT License; subtle architectural grid hero treatment (`SubtleHeroGrid`).
- **React Bits** (`https://reactbits.dev`) — Substitution recorded: React Bits' `AnimatedList` component is Pro-tier, so `AnimatedRoadmapList` was implemented with accessible local `motion` code respecting `prefers-reduced-motion`.
