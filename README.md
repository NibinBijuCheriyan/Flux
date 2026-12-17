# Flux CRM

Flux is a browser-based operations and customer management app for service centers. It brings customer tokens, service records, employee workflows, expenses, and financial reporting together in one workspace, with separate owner and employee experiences.

![React](https://img.shields.io/badge/React-18-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

## Features

### Owner and manager tools

- At-a-glance dashboard for tokens, service entries, employees, and monthly activity
- Employee onboarding, approval, and removal
- Searchable service-entry records with spreadsheet export
- Token creation and history
- Service directory for center links and reference information
- Expense tracking and profit-and-loss reporting
- Optional Google Drive backups of service-entry spreadsheets
- Center name settings
- Browser-based document formatting and lamination tools

### Employee tools

- Create customer tokens and record completed services
- View center token history and their own entries for today
- Record center expenses
- Read the service directory

### Document tools

Available to owners and managers. PDF and image processing happens in the browser; selected documents are not uploaded by these tools.

- Miscellaneous ID lamination
- Kathir ID resizing
- UHID card layout
- RC book lamination
- E-Aadhaar lamination
- Driving licence formatting

## Technology

| Area | Stack |
|---|---|
| Application | React 18, TypeScript, Vite 5 |
| Styling | Tailwind CSS 3 |
| Forms | React Hook Form, Zod |
| Backend | Supabase Auth, PostgreSQL, Realtime |
| PDF and image tools | pdfjs-dist, jsPDF, react-image-crop |
| Tables and exports | TanStack Table, SheetJS (xlsx) |
| Hosting configuration | Vercel SPA rewrite (`vercel.json`) |

## Getting started

### Requirements

- Node.js 18 or later
- npm 9 or later
- A Supabase project

### 1. Install dependencies

```bash
git clone <repository-url>
cd Flux
npm install
```

### 2. Configure Supabase

Copy `.env.example` to `.env.local` and provide the project URL and public anon key from **Supabase Dashboard → Project Settings → API**:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

These Vite variables are included in the browser bundle. Use only the Supabase project's public anon key here; never put a service-role key or other server secret in a `VITE_` variable.

To enable the optional Google Drive backup feature, configure a Google OAuth web client and add its client ID:

```env
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

Without this value, the main app works, but Google Drive connection is unavailable.

For **Forgot password** to use an email OTP, open **Supabase Dashboard → Authentication → Email Templates → Reset Password** and include `{{ .Token }}` in the email body so the user receives a code. The app verifies that code as a recovery OTP, then lets the user choose a new password. If you keep a link-only reset template, the in-app OTP flow cannot be completed.

### 3. Initialize the database

Run each SQL file in `supabase/migrations/` in numeric order using the Supabase SQL Editor. Apply both migration files beginning with `013`, then continue through `019`. The migrations establish the tables, authentication trigger, centers, role and center access policies, token behavior, services, expenses, and Realtime configuration expected by the app.

Keep the database migrations in sync with the code. Row Level Security (RLS) policies are a required part of the application's access controls.

### 4. Create an owner account and onboard employees

Register from the app and select **Owner**. Migration `018_auto_create_center_for_owner.sql` creates a center and owner profile during registration. Supabase Auth may require email verification before the account can sign in.

Employees can register with the **Employee** role. Their profile starts without a center assignment; an owner can approve them from **Employee Management**. Owners can also add an employee email from that screen, after which the employee signs up with the same email.

### 5. Start the development server

```bash
npm run dev
```

Vite prints the local URL, normally `http://localhost:5173`.

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check with TypeScript and create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint on the project TypeScript files |

## Production deployment

Build the application with `npm run build`, then deploy the generated `dist/` directory to Vercel or another static host. Configure the required `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in the hosting provider. Configure `VITE_GOOGLE_CLIENT_ID` as well if Google Drive backups are needed. The included `vercel.json` routes app paths to `index.html` for client-side navigation.

For Google Drive backups, scheduled uploads run in the browser and require the app tab to remain open. Owners can also trigger a backup manually.

## Project layout

```text
src/
├── components/
│   ├── auth/          # Sign-in and registration
│   ├── employee/      # Employee dashboard and views
│   ├── manager/       # Owner/manager tools and reporting
│   └── shared/        # Shared forms, token UI, layout, and expenses
├── context/           # Shared token state and Realtime subscription
├── hooks/             # Auth, data access, center settings, and backup hooks
├── lib/               # Supabase client, types, and UI text
└── tools/             # Client-side PDF and image tools
    ├── components/    # Shared tool components
    ├── modules/       # Individual document tools
    └── utils/         # PDF, cropping, and print helpers
supabase/
└── migrations/        # Ordered database schema and policy changes
```

## Access control and data handling

Supabase Auth handles user sessions. PostgreSQL Row Level Security policies scope database access by role and center; employees have limited access to service records, while owners and managers have center-wide management views. Configure and review these policies when applying the migrations, and do not expose a Supabase service-role key in the frontend.

Document processing takes place locally in the browser. Google Drive backups are a separate optional feature: they upload service-entry spreadsheets to the connected user's Drive and do not include tokens or stored service credentials.

## License

Private. All rights reserved.
