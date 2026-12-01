# SmartView — Home Automation Site Report & Follow-Up Software

A clean, role-based web application for managing **Home Automation** projects and daily field follow-ups, built with **MongoDB + Express** (backend) and **React + Tailwind CSS** (frontend).

## Features

### 1. Admin Dashboard (`/admin`)
- **Live Site Summary Cards**: Total Sites, Working Sites, Upcoming Sites, Completed Sites, and Pending Sites.
- **All Site Reports Table**: Filter by status (`Working`, `Upcoming`, `Completed`, `Pending`), search by site/client/city, and inspect progress bars & latest follow-up summaries.
- **Full Site Report Modal**: View complete follow-up history submitted by field users, update site status, or reassign engineers.
- **User Follow-Up Feed**: Real-time feed of every follow-up report submitted by field users.
- **Team Management**: Add and manage field engineers and admins.

### 2. User / Field Engineer Dashboard (`/user`)
- **Clean Follow-Up Entry Form**: Select a site (or add a new site), log work done, devices installed, pending items, issues faced, progress %, updated status, and next follow-up date.
- **My Submitted Follow-Ups**: View your own submitted reports. All detailed cross-site reports and analytics are shown only on the Admin Dashboard.

---

## Setup & Running

### 1. Start MongoDB
Make sure MongoDB is running locally on `mongodb://127.0.0.1:27017` (or update `MONGODB_URI` in `backend/.env` with your MongoDB Atlas connection string).

### 2. Backend Setup
```bash
cd backend
npm install
npm run seed   # Optional: loads sample Admin, Field Users, Sites, and Follow-Ups
npm run dev    # Starts API on http://localhost:6005
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev    # Starts React app on http://localhost:6004
```

### Credentials (after `npm run seed`)
- **Admin**: `keval@smartview.com` / `keval@123`
- **Employees**: `<firstname>@smartview.com` / `<firstname>@123`
