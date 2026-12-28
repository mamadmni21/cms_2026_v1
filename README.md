# Trixula — Company Management System

**Trixula** is an enterprise **Company Management System** unifying **WMS**, **Part Requester**, **HRM (10 Sub-Modules)**, **CRM**, **ERP**, and **MES** — built with React 19, TypeScript, Tailwind CSS v4, Vite, and Firebase (Google Auth + Email/Password + Cloud Firestore).

Developed for **PT Sepuh Trismatek Nusa**.

---

## Modules

- **Unified Dashboard** — Launcher buttons for WMS, Part Requester, HRM, CRM, ERP, and MES with live KPIs, isometric warehouse illustration, occupancy histogram, and interactive **24-line × 17-row** rack map.
- **WMS & Storage Management** — Zone-filtered rack layout (`Zone A–C`), inventory overview (`Stock In / Out`), part photos, and request history.
- **Part Requester System** — 3-column Request Form (cascading Level 1–3 filters, item details & photo upload, editable profile), cart batch checkout, approvals, and attachments.
- **HRM Hub (10 Sub-Modules + RBAC)** — Role-based access (`Admin`, `HR`, `Manager`, `Employee`) with offline-first mutation queue (`idempotencyKey`):
  1. Core HR (directory, org chart, contracts)
  2. Time & Attendance (GPS check-in/out, mock-location guard, selfie verification, overtime recap)
  3. Leave & Overtime (balance check, schedule conflict detection, multi-tier Manager → HR approval)
  4. Payroll & Tax (Depnaker 1/173 overtime, THR, BPJS Kesehatan & TK, PPh 21 estimate, printable PDF payslip, safe CSV bank batch export)
  5. Reimbursement (receipt photo upload & approval workflow)
  6. Performance & OKR (KPI sliders, ratings, 360° feedback)
  7. Recruitment & Onboarding (openings, candidate pipeline, document checklist)
  8. Learning & Skill Graph (catalog, module progress, skill gaps)
  9. HR Analytics (attendance trend, PKWT turnover risk, cost by department)
  10. Employee Self-Service (limited contact edits & quick links)
- **CRM** — Leads, sales pipeline stages, deal values, and win rate.
- **ERP** — Purchase orders (PO), sales orders (SO), and approval status.
- **MES** — Shop-floor work orders, line progress bars, `+10` output, and QC completion.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Auth & Database**: Firebase Authentication (Google Sign-In) & Cloud Firestore
- **Hosting**: Ready for **Vercel** (`vercel.json` included)

---

## Public GitHub Safety

The following private files are excluded by `.gitignore`:
- `.env*` (except `.env.example`)
- `firebase-applet-config.json`
- `firestore.rules` (use `firestore.rules.example` as the public template)
- `.aistudio/` and `public/assets/aistudio/`

No API keys, personal emails, or private credentials are committed to the repository.

---

## Deploy to Vercel (Recommended)

1. Push this repository to a **public GitHub repo**.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repository.
3. Framework Preset is auto-detected as **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Add the following **Environment Variables** in Vercel (values from your Firebase Console → Project Settings → Web App):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_ID` (use `(default)` unless using a named Firestore database)
   - `VITE_ADMIN_EMAIL` (optional, must match your `firestore.rules`)
5. Deploy!
6. In **Firebase Console → Authentication → Settings → Authorized domains**, add your Vercel domain (e.g. `your-app.vercel.app`) so **Continue with Google** works in production.
7. Deploy your Firestore rules locally:
   ```bash
   cp firestore.rules.example firestore.rules
   # Replace admin@example.com with your verified Google admin email
   firebase deploy --only firestore:rules
   ```

> **Note**: If `VITE_FIREBASE_*` variables are not set yet on Vercel, the app still builds and runs cleanly in **Preview Mode (Local)** using `localStorage`.

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in VITE_FIREBASE_* values (or copy firebase-applet-config.example.json -> firebase-applet-config.json)
npm run dev
```

### Verification Commands

```bash
npm run lint     # TypeScript type-check
npm test         # Run HRM domain unit tests (payroll, BPJS, PPh 21, approvals)
npm run build    # Production Vite build
```

---

## License

MIT License — © 2026 **PT Sepuh Trismatek Nusa**. All rights reserved.
