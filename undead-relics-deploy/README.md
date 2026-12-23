# UndeadRelics Storefront & Owner Vault

Local-first Next.js storefront and private admin dashboard for **UndeadRelics** — Authorized Goldback Seller (Goldbacks, Coins & Silver).

## Running Locally

```powershell
npm.cmd install
npm.cmd run dev
```

- **Storefront**: `http://localhost:3000`
- **Owner Vault Admin**: `http://localhost:3000/admin`

## Default Local Admin Credentials

Configured in `.env.local` (change before exposing publicly!):
- **Username**: `undeadrelics`
- **Password**: `goldback-vault`

---

## Hosting on a Raspberry Pi (Safe Remote Preview via Cloudflare Tunnel)

You can host this on a 64-bit Raspberry Pi (Pi 4 / Pi 5 recommended) so your friend can view and test it from his PC without opening ports on your home router.

### 1. Copy the project to your Raspberry Pi
Transfer the `undead-relics` folder (excluding `node_modules` and `.next`) via `scp`, Git, or USB drive, then SSH into the Pi.

### 2. Install Node.js 20+ and build
```bash
cd ~/undead-relics
npm install
# Edit .env.local to set a strong ADMIN_PASSWORD and SESSION_SECRET!
npm run build
npm run start
```
*(Optional: use `pm2 start npm --name undead-relics -- start` so it stays running in the background and restarts on reboot.)*

### 3. Share it securely with Cloudflare Tunnel (no port forwarding)
Install `cloudflared` on your Raspberry Pi:
```bash
# For 64-bit Raspberry Pi OS (arm64)
curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64.deb -o cloudflared.deb
sudo dpkg -i cloudflared.deb
```
Start an instant HTTPS tunnel to port 3000:
```bash
cloudflared tunnel --url http://localhost:3000
```
Cloudflare will print a live `https://....trycloudflare.com` URL that you can send straight to your friend. *(When you want a permanent URL on a custom domain, you can create a free named tunnel in the Cloudflare Zero Trust dashboard.)*

---

## Switching from Catalog Mode to Online Checkout

1. Sign in at `/admin`.
2. Click **Enable Online Checkout** at the top of the dashboard.
3. Without a Stripe key, checkout runs in **Local Checkout Preview** mode (verifying prices and stock server-side).
4. To accept real payments, add `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_SITE_URL` in `.env.local` and restart the server. All card numbers, billing info, and US shipping addresses are collected exclusively by Stripe's PCI-compliant hosted checkout—never stored on this server.
