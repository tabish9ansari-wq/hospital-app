# Hospital Queue App — Setup Guide

## Kya hai ye
- **backend/** — Node.js + Express + PostgreSQL API (multi-tenant, hospital_id se isolated)
- **frontend/** — Installable PWA. Patients queue join karte hain, live status dekhte hain. Hospital admin apni queue manage karta hai.

---

## Step 1: Database banao (free)
1. [supabase.com](https://supabase.com) ya [neon.tech](https://neon.tech) pe free account banao
2. Naya PostgreSQL project/database banao
3. "Connection string" copy karo (postgresql:// se shuru hoga)

## Step 2: Backend setup karo
```bash
cd backend
npm install
cp .env.example .env
```
`.env` file khol ke:
- `DATABASE_URL` mein apni connection string daalo
- `JWT_SECRET` mein koi bhi random long text daalo (e.g. `myhospitalapp2026secret`)

Phir database tables banao:
```bash
npm run setup-db
```
Server chalu karo:
```bash
npm start
```
Browser mein `http://localhost:3000` khol ke check karo — "Hospital Queue API chal raha hai ✅" dikhna chahiye.

## Step 3: Backend ko internet pe deploy karo (taaki phone se access ho)
Free options: [Render.com](https://render.com) ya [Railway.app](https://railway.app)
1. Apna code GitHub pe push karo
2. Render/Railway pe "New Web Service" banao, GitHub repo connect karo
3. Environment variables mein `DATABASE_URL` aur `JWT_SECRET` daalo (same jo `.env` mein the)
4. Deploy hone ke baad tumhe ek URL milega, jaise `https://your-app.onrender.com`

## Step 4: Frontend chalao
`frontend/` folder ko kisi bhi static hosting pe daal do — free options: [Vercel](https://vercel.com), [Netlify](https://netlify.com), ya seedha GitHub Pages.

Ya testing ke liye local chalao:
```bash
cd frontend
npx serve .
```

App khulte hi pehli baar backend ka URL maangega (Step 3 wala) — wahi daal do.

## Step 5: Use kaise karo
1. **Hospital admin**: "Hospital Admin Login" → "Naya Hospital" tab se register karo → apna Hospital ID note kar lo (dashboard pe dikhega) → doctors add karo
2. **Patient**: "Queue mein number lo" → Hospital ID daalo → doctor chuno → naam/phone bharo → token milega
3. Admin apni queue dekh sakta hai aur "Call" / "Done" button se patients ko aage badha sakta hai

## Update: Appointment time slots add hue hain
Agar tumhara database pehle se bana hua hai (`npm run setup-db` pehle chala chuke ho), naya feature use karne ke liye ye ek baar chalao:
```bash
cd backend
node -e "require('dotenv').config(); const fs=require('fs'); const pool=require('./config/db'); pool.query(fs.readFileSync('migration_appointment_slots.sql','utf8')).then(()=>{console.log('✅ Migration done'); pool.end();})"
```
Isse doctors ke liye working hours (default 9am-5pm, 15-min slots) set ho jaayenge — admin dashboard se change kar sakte ho.

## Agla step (jab real hospitals onboard karoge)
- Free tier hosting se paid tier pe shift karo (faster, no cold-start) — details pichli baat mein discuss ho chuki hai
- Play Store pe daalne ke liye TWA (Trusted Web Activity) wrapper use karo — agli baar poochh sakte ho iska detailed process
