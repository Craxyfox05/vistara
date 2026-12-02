# Vistara ERP — Deploy Guide

## What you are deploying

| Piece | Role |
|--------|------|
| `Client/dist` | React SPA (built) |
| `Server` | Express API on port 5000, also serves the SPA when `SERVE_CLIENT=true` |
| MySQL `erp_db` | All business data |

Same-origin setup: browser talks to `/api` on the same host. No separate frontend host required.

---

## Option A — Docker (recommended)

### 1. Install Docker Desktop
https://www.docker.com/products/docker-desktop/

### 2. Prepare secrets
```bash
cd "Vistara_App"
bash Server/scripts/prepare-deploy.sh
```
Edit `Server/deploy/.env`:
- set `ALLOWED_ORIGINS=https://your-domain.com`
- keep the generated JWT + DB passwords

### 3. Start
```bash
npm run docker:up
```

### 4. Create admin (first boot only)
```bash
npm run create:admin -- http://localhost:5000
# or with custom credentials:
# ADMIN_EMAIL=you@company.com ADMIN_PASSWORD='YourStrongPass1' npm run create:admin -- http://localhost:5000
```

### 5. Open
- Local: http://localhost:5000  
- After DNS + nginx/TLS: https://your-domain.com  

### Useful commands
```bash
npm run docker:up
npm run docker:logs
npm run docker:down
```

---

## Option B — VPS without Docker (Node + MySQL + nginx)

1. Install Node 20+, MySQL 8, nginx on the VPS.
2. Create MySQL database/user matching `Server/.env`.
3. Copy project, then:
```bash
cd Client && npm ci && npm run build
cd ../Server
cp Server/deploy/env.production.example Server/deploy/.env   # then edit DB_*/JWT_*/ALLOWED_ORIGINS
# Point DB_HOST at your MySQL; set SERVE_CLIENT=true NODE_ENV=production
npm ci --omit=dev
npm run start:prod
```
4. Put nginx in front using `Server/deploy/nginx.conf` (replace `YOUR_DOMAIN_HERE`).
5. TLS: `sudo certbot --nginx -d your-domain.com`
6. Create admin: `npm run create:admin -- https://your-domain.com`

Keep the process alive with **pm2** or **systemd**:
```bash
npm i -g pm2
cd Server && pm2 start server.js --name vistara --env production
pm2 save && pm2 startup
```

---

## Checklist before going public

- [ ] Strong unique `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`
- [ ] Strong MySQL passwords (not empty, not `Root@1234`)
- [ ] `ALLOWED_ORIGINS` = your real HTTPS origin(s)
- [ ] `ALLOW_PUBLIC_REGISTER=false` after first admin
- [ ] HTTPS enabled
- [ ] `/health` returns 200
- [ ] Login works; create a test customer/invoice

---

## Local production (already prepared on this Mac)

Currently runnable without Docker against XAMPP MySQL:

```bash
cd Server && npm run start:prod
```

Login (if still the local admin we created):
- Email: `admin@vistara.com`
- Password: `Admin@12345`

Change that password after first login on a real server.
