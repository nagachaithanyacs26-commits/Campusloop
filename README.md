# CampusLoop

CampusLoop is a React/Vite frontend with an Express and MongoDB backend. Student authentication uses a JWT in an HttpOnly cookie. Administrator authentication has its own session cookie.

## Setup

Use Node.js 20.19 or newer. Copy `backend/.env.example` to `backend/.env`, then fill in the database, JWT, administrator, and email settings below. The backend loads this file from its own directory.

Required backend settings:

```env
MONGODB_URI=your-mongodb-connection-string
JWT_SECRET=at-least-32-random-characters
ADMIN_EMAIL=your-admin-email
ADMIN_PASSWORD=your-admin-password
ADMIN_SESSION_SECRET=at-least-32-random-characters
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-campusloop-sender@gmail.com
SMTP_PASS=your-google-app-password
SMTP_FROM=CampusLoop <your-campusloop-sender@gmail.com>
CLIENT_URL=http://localhost:5173
```

For Gmail SMTP, enable 2-Step Verification on the sender account and create a Google App Password. Put that App Password in `SMTP_PASS`; do not use the regular Gmail password. Keep `backend/.env` private and do not copy these variables into frontend/Vite environment files.

Run the app from the project root:

```powershell
npm run dev
```

The frontend runs at `http://localhost:5173` and the backend at `http://localhost:5000`. Gmail SMTP connection verification runs when the backend starts in development. Registration and password recovery only report success after Nodemailer accepts the message.

## Checks

```powershell
npm run lint
npm run build
```
