# SB Solar Energy - Official Website & CRM Portal

A high-performance, modern corporate solar web platform and full-fledged CRM Admin Portal built for **SB Solar Energy (Sitapura, Jaipur, Rajasthan)**. The platform powers rooftop solar adoption, channel partner onboarding, customer service, and real-time news management under schemes like **PM Surya Ghar Muft Bijli Yojana**.

---

## 🌟 Key Features

### 1. Public Website Experience
- **Interactive Hero & Protection Modal:** Dynamic solar slideshow and dismissible **SB Solar Protection™** guarantee popup.
- **Rooftop Solar & EMI Calculator:** Accurate solar savings and EMI calculator for residential and commercial customers.
- **News, Blogs & Solar Insights:** Real-time rotating news ticker on the homepage showcasing policy revisions, government subsidies, and project milestones.
- **Find a Vendor & Channel Partner Directory:**
  - Multi-district filtering across all Rajasthan districts (Jaipur, Udaipur, Jodhpur, Sikar, Banswara, Dungarpur, etc.).
  - Search by city, pin code, or company name.
  - Interactive table and grid card views with direct WhatsApp and phone dialing.
- **Dealer & Partner Registration (`/vendor-registration`):**
  - Self-service enrollment form for dealers, distributors, and EPC installers.
  - Automatically submits applications with `Pending` status to the Admin Portal for review.
- **Customer Service & Complaints (`/complaint`):**
  - Customer ticket lodging with auto-generated complaint numbers (`CMP-XXXXX`).

### 2. Admin CRM Portal (`/admin`)
- **Dashboard:** Live KPI overview (pipeline value, lead counts, active deals, approved vendors, revenue analytics, and recent activity logs).
- **Deals Pipeline:** Drag-and-drop / stage pipeline tracker (Qualified, Proposal Sent, Negotiation, Closing).
- **Leads & Contacts Management:** Lead capture from website quote forms and contact channels.
- **Vendor & Partner Management (`/admin/vendors`):**
  - Live review queue for all website vendor registrations.
  - One-click **Approve** and **Reject** controls.
  - Strict visibility gate: only approved vendors are displayed on the public Contact page.
- **News & Blog Management (`/admin/news`):**
  - Rich authoring modal to publish, edit, or toggle news on the homepage ticker.
  - **Local Image File Upload:** Direct file picker with drag-and-drop support.
  - **Client-Side Compression:** Canvas-based auto-optimization reducing 3–5 MB camera photos to ~50–80 KB WebP/JPEG for instant website loading.
  - **Curated Solar Presets:** 8 high-resolution solar image presets for quick publishing.
  - Real-time bidirectional sync with the homepage.
- **Complaints & Service Requests:** Ticket status tracking (`Not Process Yet`, `In Process`, `Closed`).

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** React 18 with Vite
- **Language:** TypeScript
- **Styling:** Tailwind CSS & Lucide React
- **Animations:** Framer Motion
- **Routing:** React Router DOM (v6)

### Backend (Dual Architecture)
1. **Node.js & Express REST API:**
   - Location: `backend/`
   - Express 4.x with MySQL connection pooling (`mysql2/promise`).
   - JSON parsing with 15MB payload support for base64 uploads.
   - Dedicated route handlers: `/api/leads`, `/api/deals`, `/api/contacts`, `/api/tasks`, `/api/vendors`, `/api/quotes`, `/api/complaints`, `/api/users`, `/api/news`, `/api/upload`.
2. **PHP REST API (cPanel / Apache / LiteSpeed):**
   - Location: `backend/api/`
   - Modular PHP PDO endpoints with CORS and JSON response formatting.
   - Prepared for direct deployment on MilesWeb / cPanel shared hosting.

### Database
- **MySQL (v8.0+ / MariaDB):**
  - `leads`: Customer inquiries and solar quotations.
  - `deals`: Commercial deal pipeline.
  - `contacts`: Central directory.
  - `tasks`: Daily follow-up tasks.
  - `vendors`: Registered dealers and installers (`status`: `Pending`, `Approved`, `Rejected`).
  - `quotes`: Rooftop solar calculation requests.
  - `users`: Admin and customer portal authentication.
  - `complaints`: Service and warranty tickets.
  - `news_updates`: Dynamic news and blogs ticker (`image_url`: `MEDIUMTEXT`).

---

## 📁 Project Structure

```
sb_solar_energy_website/
├── api.zip                        # Pre-packaged PHP backend API for cPanel
├── dist.zip                       # Pre-packaged production build of the frontend
├── backend/                       # Node.js + Express Backend
│   ├── api/                       # Standalone PHP API for Apache/cPanel hosting
│   │   ├── auth.php
│   │   ├── db.php
│   │   ├── news.php               # News & blogs DB endpoint
│   │   ├── upload.php             # Image & file upload endpoint
│   │   └── vendors.php            # Vendor registration & approval endpoint
│   ├── config/
│   │   └── db.js                  # MySQL connection pool
│   ├── routes/                    # Express route controllers
│   ├── schema.sql                 # Complete MySQL schema & initial seed data
│   └── server.js                  # Express server entry point
├── frontend/                      # React + Vite Frontend
│   ├── src/
│   │   ├── components/            # Shared UI components
│   │   ├── data/                  # Local storage fallbacks & mock data
│   │   │   ├── newsStorage.ts     # News persistent storage & event emitter
│   │   │   └── vendorStorage.ts   # Vendor persistent storage & event emitter
│   │   ├── pages/                 # Public website pages
│   │   │   ├── Contact.tsx        # Contact & Find a Vendor page
│   │   │   ├── Home.tsx           # Homepage with live news ticker
│   │   │   └── VendorRegistration.tsx # Dealer enrollment form
│   │   ├── pages/admin/           # Admin CRM portal pages
│   │   │   ├── NewsManagement.tsx # News authoring & image upload
│   │   │   └── VendorManagement.tsx # Vendor approval dashboard
│   │   └── services/
│   │       └── api.ts             # API client connecting frontend to backend
│   └── package.json
└── README.md
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18.x or v20.x recommended)
- **MySQL** (v8.0 or MariaDB)

### 2. Database Setup
1. Create a MySQL database named `sb_solar`:
   ```sql
   CREATE DATABASE sb_solar CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Import the schema and initial seed data:
   ```bash
   mysql -u root -p sb_solar < backend/schema.sql
   ```

### 3. Backend Setup (Node.js)
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   npm install
   ```
2. Configure environment variables in `backend/.env`:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=root
   DB_NAME=sb_solar
   FRONTEND_URL=http://localhost:5173
   ```
3. Start the server:
   ```bash
   npm start
   # or for auto-reload during development:
   npm run dev
   ```
   *Health Check: http://localhost:5000/api/health*

### 4. Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

3. To build for production:
   ```bash
   npm run build
   ```

---

## 📦 Deployment (cPanel / MilesWeb Hosting)

The project includes pre-built deployment bundles in the root directory:

1. **Frontend Deployment:**
   - Unzip `dist.zip` directly into your server's `public_html/` root.
   - Includes `.htaccess` for Single Page Application (SPA) routing.
2. **Backend API Deployment:**
   - Unzip `api.zip` into `public_html/api/`.
   - Update database credentials in `public_html/api/db.php`.
   - The API will automatically create any missing tables (like `news_updates` and `vendors`) on first hit.

---

## 🔒 License

Proprietary software built for **SB Solar Energy**. All rights reserved.
