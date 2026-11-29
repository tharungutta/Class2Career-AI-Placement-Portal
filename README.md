# Class to Career — AI Smart Placement & Skill-Gap Portal

<p align="center">
  <strong>From classroom learning to career-ready opportunities.</strong><br />
  An AI-powered campus placement platform connecting students, recruiters, and placement officers.
</p>

<p align="center">
  <a href="https://class2career-ai-placement-portal-production.up.railway.app"><strong>🌐 Live Website</strong></a>
  &nbsp;•&nbsp;
  <a href="https://github.com/tharungutta/Class2Career-AI-Placement-Portal"><strong>💻 GitHub Repository</strong></a>
</p>

<p align="center">
  <img alt="Java 17" src="https://img.shields.io/badge/Java-17-orange?logo=openjdk&logoColor=white" />
  <img alt="Spring Boot 3" src="https://img.shields.io/badge/Spring%20Boot-3.4-6DB33F?logo=springboot&logoColor=white" />
  <img alt="React 18" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Ready-3178C6?logo=typescript&logoColor=white" />
  <img alt="MySQL 8" src="https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white" />
</p>

---

## 📌 Overview

**Class to Career** is a full-stack campus placement and career-readiness portal designed to make the journey from academics to employment more structured, measurable, and accessible.

The platform brings **students, recruiters, and campus placement officers** into one connected workspace. Students can discover suitable opportunities, understand their skill gaps, verify their skills, improve their resumes, and prepare for upcoming hiring deadlines. Recruiters can manage job postings and candidates, while placement officers can coordinate drives and monitor campus-wide placement activity.

Built with **Java 17, Spring Boot 3.4, Spring Security, MySQL 8, React 18, TypeScript, and Vite**, the platform also provides AI-powered preparation support through Gemini.

> **Live application:** [Open Class to Career](https://class2career-ai-placement-portal-production.up.railway.app)

---

## ✨ Features

### 🎓 1. Student Workspace

| Feature | What it does |
| --- | --- |
| **Skill-gap analysis** | Compares verified student skills with each published job's requirements and highlights matched and missing skills. |
| **Academic eligibility** | Evaluates CGPA, branch, and graduation year separately from skill matching. |
| **ATS resume checker** | Analyses PDF and Word resumes, provides an ATS compatibility score, section-wise feedback, and improvement suggestions. |
| **Resume preview & application gate** | Lets students preview uploaded resumes and requires an ATS score above 80% before applying. |
| **Skill verification tests** | Provides randomized 20-question MCQ assessments for catalog skills. A score of at least 75% is required to pass. |
| **Proctored exam experience** | Includes full-screen exam mode, webcam monitoring, microphone-level monitoring, a 10-minute countdown, question navigation, and keyboard shortcuts. |
| **Attempt history** | Keeps previous skill-test attempts available with learning-resource links. |
| **AI preparation roadmap** | Uses Gemini to generate role-specific study plans based on missing skills and job deadlines, with progress tracking. |
| **Missed opportunities archive** | Keeps expired opportunities accessible separately from active openings, so students can continue preparing. |
| **Application tracker** | Offers List and Table views, application milestones, recruiter feedback, and upcoming drive information. |
| **Notifications & reminders** | Notifies students about application updates and scheduled drives, with alerts for deadlines or drives approaching within 24 hours. |
| **Drive calendar** | Shows placement drives and supports Google Calendar export and downloadable `.ics` invites. |

### 🧑‍💼 2. Recruiter Portal

- Create and manage internship and full-time job postings.
- Review candidate profiles, resumes, skill matches, and academic eligibility.
- Filter candidates by application status.
- Update candidate statuses in bulk: **Shortlisted, Selected, or Rejected**.
- Add feedback notes for candidates.
- Export candidate/application data to CSV.
- Schedule technical assessments and interview drives.

### 🏫 3. Placement Officer Portal

- Coordinate and schedule campus placement drives.
- Make drive schedules visible to eligible students.
- Monitor campus-wide placement funnel metrics and hiring trends.
- Review charts highlighting commonly missing skills.
- Access the verified company directory.

### 🔐 4. Security, Performance & Accessibility

- Email/password authentication and Google Sign-In.
- Spring Security with HttpOnly JWT cookies and CSRF protection.
- Sliding inactivity-based session timeout.
- Route-based frontend code splitting and compressed assets.
- Immutable asset caching and a custom 404 page.
- Lightweight loading animation for longer page loads.
- Keyboard-accessible skip link, semantic page landmarks, accessible labels, and reduced-motion support.
- Keyboard shortcuts and clear question states in skill assessments.

---

## 🧰 Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite |
| **Styling & UI** | Tailwind CSS, Motion, Lucide Icons |
| **Charts & Visualisation** | Recharts |
| **Backend** | Java 17, Spring Boot 3.4 |
| **Security** | Spring Security, HttpOnly JWT cookies, CSRF |
| **Persistence** | Spring Data JPA, Hibernate |
| **Database** | MySQL 8.0 |
| **Database Migrations** | Flyway |
| **Document Processing** | Apache PDFBox |
| **AI Integration** | Google Gemini |
| **Deployment & Containers** | Docker, Docker Compose, Railway |

---

## 🏗️ Application Architecture

The application follows a frontend–backend architecture:

1. **React frontend** — provides role-based workspaces and communicates with the backend through application APIs.
2. **Spring Boot backend** — handles authentication, business logic, placement workflows, resume processing, skill assessments, and data access.
3. **MySQL database** — stores application data, with Flyway managing database schema migrations.
4. **External integrations** — support AI-generated preparation plans, Google authentication/calendar workflows, and deployment.

```text
┌──────────────────────────────────────────────────────┐
│                    React Frontend                    │
│             React • TypeScript • Vite                │
│        Student • Recruiter • Placement Officer       │
└─────────────────────────┬────────────────────────────┘
                          │ API requests
                          ▼
┌──────────────────────────────────────────────────────┐
│                  Spring Boot Backend                 │
│       REST APIs • Spring Security • Business Logic   │
│       Resume Analysis • Skill Tests • Job Matching   │
└─────────────────────────┬────────────────────────────┘
                          │ JPA / Hibernate
                          ▼
┌──────────────────────────────────────────────────────┐
│                     MySQL 8.0                        │
│                Persistent Application Data           │
│                   Flyway Migrations                  │
└──────────────────────────────────────────────────────┘

       External integrations: Gemini • Google Sign-In
                 Google Calendar • Railway
```

---

## 📂 Project Structure

```text
Class2Career-AI-Placement-Portal/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/              # Spring Boot application source
│   │   │   └── resources/         # Configuration and Flyway migrations
│   │   └── test/                  # Backend tests
│   └── mvnw / mvnw.cmd            # Maven Wrapper
│
├── frontend/
│   ├── src/                       # React and TypeScript application
│   ├── public/                    # Static frontend assets
│   └── package.json               # Frontend scripts and dependencies
│
├── scripts/                       # Build and startup helper scripts
├── Dockerfile                     # Multi-stage application image
├── docker-compose.yml             # Local multi-container setup
├── railway.toml                   # Railway deployment configuration
├── .env.example                   # Environment variable template
└── README.md
```

*This is a high-level guide to the repository. Individual source folders may contain additional modules and configuration files.*

---

## 🚀 Getting Started

You can run the project locally using Docker (recommended) or start the backend and frontend separately.

### Prerequisites

| Tool | Version |
| --- | --- |
| Java | 17 or later |
| Node.js | 20 or later |
| MySQL | 8.0 |
| Docker Desktop | Required for the Docker option |
| Git | Latest recommended |

### Option 1 — Run with Docker (Recommended)

**1. Clone the repository**

```bash
git clone https://github.com/tharungutta/Class2Career-AI-Placement-Portal.git
cd Class2Career-AI-Placement-Portal
```

**2. Create your environment file**

macOS / Linux:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Open `.env` and provide your own local configuration values. Refer to `.env.example` for the required variable names. Configure values such as database credentials, a secure JWT signing secret, and optional Gemini and Google OAuth credentials.

**3. Build and start the application**

```bash
docker compose up --build -d
```

**4. Open the application**

Visit [http://localhost:8080](http://localhost:8080) in your browser.

To stop the containers:

```bash
docker compose down
```

### Option 2 — Run Backend and Frontend Separately

**1. Clone the repository**

```bash
git clone https://github.com/tharungutta/Class2Career-AI-Placement-Portal.git
cd Class2Career-AI-Placement-Portal
```

**2. Configure the environment**

Create your local `.env` file from `.env.example` and configure the required values. Make sure a local MySQL 8.0 server is running and the database connection settings match your configuration.

**3. Start the Spring Boot backend**

Open a terminal:

```bash
cd backend
./mvnw spring-boot:run
```

On Windows PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

**4. Start the React frontend**

Open a second terminal from the repository root:

```bash
cd frontend
npm install
npm run dev
```

**5. Open the local frontend**

Use the development URL printed by Vite in your terminal.

---

## ⚙️ Configuration & Security Notes

- Start with `.env.example`; create your own `.env` locally.
- Never commit real passwords, JWT signing secrets, API keys, OAuth secrets, or production environment files.
- Use your own credentials for optional Gemini and Google integrations.
- Keep local database configuration consistent with the backend configuration.
- Do not reuse production secrets in a local development environment.

---

## 🧪 Main User Workflows

**For students**

1. Create an account and sign in.
2. Complete the profile and academic details.
3. Explore published placement opportunities.
4. Review skill matches, missing skills, and eligibility.
5. Upload a resume and review the ATS feedback.
6. Complete skill verification assessments.
7. Follow the AI-generated preparation roadmap.
8. Apply for suitable roles and track application updates and drives.

**For recruiters**

1. Sign in to the recruiter workspace.
2. Publish internship or full-time opportunities.
3. Review eligible applicants and their profiles.
4. Update application decisions and provide feedback.
5. Schedule drives and export candidate information.

**For placement officers**

1. Access the placement management workspace.
2. Schedule campus drives.
3. Monitor placement activity and hiring analytics.
4. Review skill-gap trends across students.

---

## 🌱 Future Scope

The platform is designed to support further enhancements such as richer analytics, expanded skill-question libraries, additional learning integrations, and more placement workflow automation.

---

## 👨‍💻 Project Repository

**Class to Career — AI Smart Placement & Skill-Gap Portal**

- **GitHub:** [tharungutta/Class2Career-AI-Placement-Portal](https://github.com/tharungutta/Class2Career-AI-Placement-Portal)
- **Live Website:** [Open Class to Career](https://class2career-ai-placement-portal-production.up.railway.app)

---

<p align="center">
  <strong>Class to Career</strong><br />
  <em>Discover your gaps. Build your skills. Get career-ready.</em>
</p>
