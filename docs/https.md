# HTTPS Setup (LM-287)

Production traffic terminates TLS at a Caddy reverse proxy
([`deploy/Caddyfile`](../deploy/Caddyfile)) that serves `frontend/dist` and
proxies `/api` to the Express backend on `127.0.0.1:4000`. Caddy issues and
renews Let's Encrypt certificates automatically.

## Prerequisites

- The domain (placeholder `app.example.com`) has DNS `A`/`AAAA` records pointing
  at the server, and inbound TCP 80 and 443 are open in the firewall/cloud
  security group. Port 4000 must **not** be exposed: the backend now binds to
  `HOST=127.0.0.1` by default.
- `frontend/dist` built (`npm run build`, see `docs/deployment.md`) and the API
  running (`npm run start`).
- `backend/.env.production` uses the public HTTPS origin:

  ```env
  CORS_ORIGIN=https://app.example.com
  FRONTEND_URL=https://app.example.com
  TRUST_PROXY=1
  HOST=127.0.0.1
  ```

  and `frontend/.env.production` sets `VITE_API_URL=https://app.example.com`
  before building.

## Launch the proxy

1. Replace `app.example.com` in `deploy/Caddyfile` with the real hostname
   (nothing else needs editing; adjust `root` if the repo is not at
   `/srv/life-memory`).
2. Start Caddy from the repository root (systemd unit example):

   ```bash
   sudo caddy validate --config deploy/Caddyfile --adapter caddyfile
   sudo caddy run --config deploy/Caddyfile --adapter caddyfile
   ```

   Example `/etc/systemd/system/life-memory-caddy.service` with
   `ExecStart=/usr/bin/caddy run --config /srv/life-memory/deploy/Caddyfile --adapter caddyfile`.

## What the config does

- **TLS + redirect:** Caddy's automatic HTTPS serves 443 with an ACME-issued
  certificate and redirects `http://app.example.com/*` to
  `https://app.example.com/*` with `308`.
- **HSTS:** `Strict-Transport-Security: max-age=31536000; includeSubDomains` on
  HTTPS responses only (add `preload` yourself once every subdomain is HTTPS;
  it is deliberately omitted here).
- **SPA hosting:** `try_files {path} /index.html` so deep links (`/login`,
  `/memories`, `/reset-password`) load React Router. `/assets/*` is cached as
  `public, max-age=31536000, immutable`; `index.html`/routes are `no-cache`.
- **API proxy:** `/api/*` → `127.0.0.1:4000`. Caddy overwrites `X-Forwarded-For`,
  `X-Forwarded-Proto` and `X-Forwarded-Host` with the real connection values, so
  client-supplied forwarding headers are not trusted; `TRUST_PROXY=1` matches
  this single hop.
- **Renewal:** automatic. Certificates live in Caddy's data directory (default
  `/var/lib/caddy/.local/share/caddy`); keep that directory persistent and
  back it up. Ensure `caddy` restarts after reboot.

### Behind a cloud load balancer

If a managed load balancer terminates TLS (instead of Caddy), point its
HTTPS listener at the frontend static host or an internal Caddy instance and
still enable HTTP→HTTPS redirect, HSTS, and (for the API) `TRUST_PROXY` matching
the extra hop count (e.g. `TRUST_PROXY=2` for LB + Caddy); never trust `*`.

## Verify

```bash
# 1. HTTPS serves the SPA and API health over a valid cert
curl -I https://app.example.com/
curl -s https://app.example.com/api/health

# 2. HTTP redirects to HTTPS (308)
curl -I http://app.example.com/

# 3. HSTS present on HTTPS (and absent on the HTTP redirect)
curl -sI https://app.example.com/ | grep -i strict-transport-security
curl -sI http://app.example.com/ | grep -i strict-transport-security || echo "no HSTS over HTTP (expected)"

# 4. Backend is loopback-only (should NOT be reachable from another host)
ss -ltnp | grep 4000   # expect 127.0.0.1:4000
```

Local checks without a public domain: inspect `deploy/Caddyfile` and run
`node --test backend/test/https-config.test.js`; `caddy validate` requires the
`caddy` binary.
