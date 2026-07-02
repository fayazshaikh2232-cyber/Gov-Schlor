# Government Scholarship Recommendation System (Demo)

This project is split into:

- `frontend`: Next.js (App Router) + Tailwind CSS + shadcn-style UI + Lucide icons
- `backend`: FastAPI recommendation API with a weighted scoring engine

## Features

- Onboarding form captures:
  - GPA
  - Annual family income
  - Category (General/OBC/SC/ST)
  - Gender
  - Current degree
- Dashboard shows top 5 recommended scholarships with match percentage
- Local JSON scholarship corpus (vector DB mock) ranked by profile fit

## Backend setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API endpoint: `POST /recommendations`

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Optional environment variable:

```bash
NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000
```

Frontend URL: `http://localhost:3000`

Copy `frontend/.env.example` to `frontend/.env.local` if you need a non-default API URL.

---

## Step-by-step: how this project is built (and how you can reproduce it)

### 0. Prerequisites

Install **Node.js 18+** (includes `npm`) and **Python 3.10+**. On Windows, use PowerShell or Command Prompt.

### 1. Define the problem and data

- Decide which **user fields** drive eligibility (here: GPA, family income, social category, gender, degree level).
- Create a **scholarship corpus**: each record has thresholds and allowed values, e.g. `min_gpa`, `max_income`, `allowed_categories`, `allowed_genders`, `allowed_degrees`, plus display fields (`name`, `provider`, `description`, `link`).
- Store it as **`backend/scholarships.json`** so you can edit schemes without code changes.

### 2. Build the API (backend)

1. Create a virtual environment so dependencies stay isolated:

   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. **Models**: Use Pydantic (`UserProfile`, `ScholarshipRecommendation`) to validate JSON in/out and document the API.

3. **Scoring**: Implement a function that compares one user to one scholarship and returns a numeric **match score** plus **reason strings** (for transparency). This repo uses **weighted partial credit** (GPA, income proximity, category, gender, degree).

4. **Route**: `POST /recommendations` loads the JSON, scores every scholarship, sorts descending, returns the **top 5**.

5. **CORS**: Allow your frontend origin (`http://localhost:3000`) so the browser can call the API.

6. Run the server:

   ```powershell
   uvicorn main:app --reload --port 8000
   ```

   Health check: `GET http://127.0.0.1:8000/health`

### 3. Build the UI (frontend)

1. Bootstrap **Next.js** (App Router) with TypeScript and Tailwind.

2. Add **UI primitives** (buttons, inputs, cards, select, progress) consistent with your design system (here: shadcn-style + `cn()` helper in `lib/utils.ts`).

3. **Single page flow** (`app/page.tsx`): form state → `POST` to `${NEXT_PUBLIC_BACKEND_URL}/recommendations` → render the list with match percentage, reasons, and external links.

4. **Validation**: Mirror backend constraints on the client (e.g. GPA 0–10) for fast feedback; the API remains the source of truth.

5. **Metadata**: Set `title` and `description` in `app/layout.tsx` for SEO and browser tab text.

6. Run the dev server:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

7. Production check:

   ```powershell
   npm run build
   ```

### 4. Wire frontend and backend

1. Start **backend first** on port `8000`, then **frontend** on port `3000`.
2. If the API runs elsewhere, set `NEXT_PUBLIC_BACKEND_URL` in `frontend/.env.local` (see `.env.example`).
3. Submit the form; you should see ranked results. If you see a network error, confirm CORS and that both servers are running.

### 5. Architecture (mental model)

```text
User form (Next.js)  --POST JSON-->  FastAPI /recommendations
                                            |
                                            v
                                    load scholarships.json
                                            |
                                            v
                              score & sort each scholarship
                                            |
                                            v
                              top 5 JSON  <--  reasons + match %
```

### 6. Windows PowerShell tip

Older PowerShell may not support `&&` between commands. Run commands on separate lines, or use `;` instead of `&&`.
