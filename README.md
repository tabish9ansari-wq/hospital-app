# MediCore HMS — Offline-first local setup

## Requirements
- Node.js 20 or newer
- VS Code (recommended)
- Internet is needed once to download dependencies. After npm install finishes, local use does not require internet.

## First-time setup on Windows PowerShell
1. Download/clone the repository and open its folder in VS Code.
2. In Terminal run:

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run setup-db
```

3. Open backend/.env and replace JWT_SECRET with a long private random value. Keep DATABASE_MODE=local.
4. Start MediCore:

```powershell
npm start
```

5. Open http://localhost:3000, register a demo hospital and add a doctor.

## Local data
- The embedded database is stored in data/medicore at the project root.
- Do not delete this folder: it contains local records.
- Stop the server before copying this folder for a backup.
- Keep the laptop powered on while staff are using the system.

## Multiple computers in one hospital
Connect the server laptop and staff computers to the same router/switch. Staff can then open http://SERVER-LAN-IP:3000. LAN configuration, firewall rules and security hardening must be completed before a real pilot.

## Limitations
Local-only mode does not provide cloud backup, remote access, WhatsApp/SMS or online payment processing. Cloud backup and offline-to-cloud synchronization are future work; local data does not sync automatically.

## Safety
This is a development build, not ready for real patient records or clinical use. Before any hospital pilot, implement and test staff roles, access controls, audit logs, encryption, secure backups and restore procedures, tenant isolation, privacy/security review and recovery processes. Use fake/demo data during development.
