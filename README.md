# MUJ Placement & Internship Portal

A production-ready college placement and internship management platform.

## Features

✅ **Automatic Student Onboarding** - Bulk upload via CSV/Excel with activation emails  
✅ **Structured Student Profiles** - Skills, projects, internships with evidence  
✅ **Job Postings** - Dynamic requirements and eligibility criteria  
✅ **AI Ranking Engine** - Explainable JD-based scoring with score breakdowns  
✅ **Evidence-based Credibility** - Trust scores based on verifiable evidence  
✅ **Dynamic Data Export** - CSV, Excel export with custom fields  
✅ **Analytics Dashboard** - Skill trends, activation rates, placement stats  

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: FastAPI, Python 3.11+, SQLAlchemy
- **Database**: PostgreSQL 15
- **Cache**: Redis 7
- **Auth**: JWT with role-based access control
- **Deployment**: Docker, Docker Compose, Nginx

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development)
- Python 3.11+ (for local development)

### Running with Docker

```bash
# Clone the repository
git clone <repository-url>
cd internship-portal

# Copy environment template
cp .env.example .env

# Start all services
docker-compose up --build

# Access the application
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Local Development

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Project Structure

```
├── backend/
│   ├── app/
│   │   ├── models/      # SQLAlchemy models
│   │   ├── schemas/     # Pydantic schemas
│   │   ├── routers/     # API endpoints
│   │   ├── services/    # Business logic
│   │   ├── core/        # Auth, security
│   │   ├── config.py    # Settings
│   │   ├── database.py  # DB connection
│   │   └── main.py      # FastAPI app
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   ├── app/             # Next.js App Router pages
│   ├── lib/             # API client, stores
│   ├── components/      # Reusable components
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml
├── nginx.conf
└── .env.example
```

## User Roles

| Role | Capabilities |
|------|-------------|
| **Super Admin** | Full system access, user management |
| **Placement Admin** | Manage students, jobs, rankings |
| **Student** | Complete profile, apply to jobs |

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/activate` - Activate account

### Admin
- `POST /api/admin/students/upload` - Bulk upload students
- `GET /api/admin/students/activation-status` - Get activation stats
- `POST /api/admin/jobs` - Create job posting
- `GET /api/admin/jobs/{id}/rankings` - Get ranked candidates
- `POST /api/admin/jobs/{id}/shortlist` - Shortlist candidates

### Student
- `GET /api/student/profile` - Get profile
- `PATCH /api/student/profile` - Update profile
- `POST /api/jobs/{id}/enroll` - Apply to job

### Analytics
- `GET /api/analytics/dashboard` - Dashboard stats
- `GET /api/analytics/skills/demand` - Skill demand trends

## License

MIT License
