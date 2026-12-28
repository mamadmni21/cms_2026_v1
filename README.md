# WMS — Warehouse Management & Part Requester System

An enterprise-inspired **Warehouse Management System (WMS)** and **Part Requester System** built with React, TypeScript, Tailwind CSS, and Firebase Firestore.

Developed for **PT Sepuh Trismatek Nusa**.

---

## Features

- **WMS Dashboard**
  - Live inventory KPI cards with SVG sparklines (`Product Stock`, `Total Checkout`, `Total Capacity`, `Low Stock Item`)
  - Architectural isometric warehouse cutaway illustration
  - Summary occupancy histogram and live warehouse metrics ledger
  - Interactive **24-line × 17-row** rack layout map with bin inspector (toggle `Full` / `Not Full` / `Empty` and jump directly to Part Requester for the assigned SKU)
- **Storage Management**
  - Expanded zone-filtered rack layout view (`Zone A`, `Zone B`, `Zone C`) persisted locally
- **Part Requester System**
  - **Request Form**: 3-column desktop workspace (`Item Search` with cascading Level 1–3 filters & pagination, `Item Details` with stock validation & photo upload, and editable `Profile` panel) plus bottom material cart with row selection and Request / Delete / Cancel actions
  - **History**: Filterable request log (`Pending`, `Approved`, `Issued`, `Rejected`), status transitions, notes, and supporting file/photo attachments
  - **Inventory Overview**: KPI strip, low-stock filter, Stock In / Stock Out adjustments, part photo uploads, new SKU creation modal, and one-time Firestore catalog seeding
- **Automatic Firebase Sync**
  - Connects automatically on boot to read the shared non-sensitive catalog (`parts`, `partAssets`)
  - Uses Firebase Google Auth with local session persistence for authenticated writes, stock deductions, private request history, and profile storage
  - Compresses uploaded part photos, profile avatars, and attachments client-side to fit cleanly inside Firestore document limits
  - Works seamlessly out of the box with `localStorage` fallback and 16 pre-populated industrial spare parts
- **Floating Copyright Footer** pinned cleanly at the bottom of the screen

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend / Database**: Firebase Authentication (Google) & Cloud Firestore
- **Tooling**: ESLint with `@firebase/eslint-plugin-security-rules`

---

## Getting Started

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd wms-part-requester-system
npm install
```

### 2. Configure Firebase

The live config files (`firebase-applet-config.json` and `firestore.rules`) are excluded from Git via `.gitignore` so personal project details and admin emails stay private.

```bash
cp firebase-applet-config.example.json firebase-applet-config.json
cp firestore.rules.example firestore.rules
cp .env.example .env.local
```

Update:
1. **`firebase-applet-config.json`** with your Firebase Web App configuration from the Firebase Console (`firestoreDatabaseId` defaults to `"(default)"` for standard databases).
2. **`firestore.rules`** — replace `admin@example.com` with your verified Google admin email, then deploy rules:
   ```bash
   firebase deploy --only firestore:rules
   ```
3. **`.env.local`** — optionally set `VITE_ADMIN_EMAIL=your-admin-email@domain.com` to match your security rules.

### 3. Run the development server

```bash
npm run dev
```

### 4. Build and type-check

```bash
npm run lint
npm run build
```

---

## Project Structure

```text
├── src/
│   ├── components/
│   │   ├── Dashboard/          # KPI sparklines, isometric SVG warehouse, rack grid
│   │   ├── RequestForm/        # Item search, item details, profile, cart panels
│   │   ├── HistoryTab.tsx      # Request history & attachments modal
│   │   ├── InventoryTab.tsx    # Inventory KPIs, stock adjustments & add-part modal
│   │   ├── StorageManagementView.tsx
│   │   ├── ConfirmModal.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── PartSchematic.tsx
│   │   └── ToastContainer.tsx
│   ├── data/
│   │   ├── seedData.ts         # Neutral sample catalog & initial request history
│   │   └── warehouseLayout.ts  # 24x17 warehouse rack layout generator & helpers
│   ├── lib/
│   │   ├── firebase.ts         # Firebase initialization & structured error helper
│   │   ├── firestoreService.ts # Firestore CRUD & batch checkout operations
│   │   └── imageUtils.ts       # Client-side image compression for Firestore assets
│   └── types/wms.ts            # Shared TypeScript interfaces & blueprint limits
├── firebase-blueprint.json     # Firestore data schema blueprint
├── firebase-applet-config.example.json
├── firestore.rules.example     # Hardened Firestore rules template
├── firestore.rules.test.ts     # Dirty Dozen security rules verification spec
└── security_spec.md            # Security invariants & attack test matrix
```

---

## Security Notes

- Do **not** commit `.env.local`, `firebase-applet-config.json`, or a personalized `firestore.rules` file to a public repository.
- Review and tailor `firestore.rules` (and configure App Check / API key HTTP referrer restrictions in Google Cloud Console) before deploying to production.
- Uploaded attachments and images are compressed and validated strictly below Firestore's 1 MB document limit.

---

## License

MIT License — © 2026 **PT Sepuh Trismatek Nusa**. All rights reserved.
