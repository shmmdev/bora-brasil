# Deploy — VPS + Cloudflare Tunnel

Demo: https://demo-bora-brasil.shamim.dev
Server: `vps-66ee41bb`, Ubuntu 26.04, Docker 29 + Compose v5.

Everything lives in `/opt/sideprojects/bora-brasil/`:

```
src/          git clone of this repo
site/         git archive output — the only directory nginx serves
compose.yaml  copied from deploy/
nginx.conf    copied from deploy/
.env          TUNNEL_TOKEN, mode 600, never committed
```

Nothing listens on the internet. `tunnel` dials out to Cloudflare; `web` publishes
only on `127.0.0.1:8080` for local `curl`. No firewall rule, no certbot.

## Update (manual, by choice)

Run from `/opt/sideprojects/bora-brasil`:

```bash
git -C src pull --ff-only
rm -rf site/* && git -C src archive HEAD | tar -x -C site --exclude={AGENTS.md,README.md,deploy,scripts}
```

No restart — nginx reads from disk per request. Only `compose.yaml` / `nginx.conf`
changes need `docker compose up -d`.

There is deliberately **no cron and no auto-deploy**: menu syncs land in git hourly,
the VPS sees them on the next manual pull.

`git archive` rather than mounting `src/`, so `.git/` and the workflow never reach the
web root. `AGENTS.md`, `README.md`, `deploy/` and `scripts/` are excluded for the same
reason — they are internal notes, not content. `CREDITS.md` stays: Unsplash attribution.

## Rebuild from scratch

```bash
sudo mkdir -p /opt/sideprojects/bora-brasil && sudo chown deploy:deploy /opt/sideprojects/bora-brasil
cd /opt/sideprojects/bora-brasil
git clone git@github.com:shmmdev/bora-brasil.git src
cp src/deploy/compose.yaml src/deploy/nginx.conf .
mkdir -p site && git -C src archive HEAD | tar -x -C site --exclude={AGENTS.md,README.md,deploy,scripts}
cp src/deploy/.env.example .env      # then paste TUNNEL_TOKEN
chmod 600 .env
docker compose up -d
```

The clone authenticates with the read-only deploy key `~/.ssh/bora_deploy`
(repo → Settings → Deploy keys). It cannot push; the hourly menu sync pushes from
GitHub Actions with its own `GITHUB_TOKEN`.

## Tunnel

Cloudflare Zero Trust → Networks → Tunnels → `bora-preview`.

```
demo-bora-brasil.shamim.dev  →  http://web:80
```

`web:80` is the compose service name — cloudflared resolves it on the compose
network. Not `localhost`, not `127.0.0.1`.

## Verify

```bash
curl -sI http://127.0.0.1:8080/ | grep -i -E 'HTTP|x-robots'
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/.git/config       # 403
curl -s -o /dev/null -w '%{http_code}\n' https://demo-bora-brasil.shamim.dev/AGENTS.md   # 404
curl -s -o /dev/null -w '%{http_code}\n' https://demo-bora-brasil.shamim.dev/deploy/README.md   # 404
curl -s -o /dev/null -w '%{http_code}\n' https://demo-bora-brasil.shamim.dev/data/menu.json   # 200
```

`menu.json` at 200 is the meaningful one: the menu is fetched client-side, so a bad
path or MIME type shows as an empty menu, not a broken page.

`X-Robots-Tag: noindex` is a demo-host decision — remove it from `nginx.conf` when
this moves to the real domain, or the production site will be invisible to Google.

## Known gaps

- `sitemap.xml`, `robots.txt` and canonical/`og:url` still name `borabrasil.co.uk`.
  Harmless on a demo; wrong once the real host is decided.
- `nginx:alpine` floats. Deliberate — content is bind-mounted, so there is nothing
  to rebuild. Pin to an exact tag the day rollbacks need to be reproducible.
- `scripts/`, `README.md` and `CREDITS.md` are published. Harmless; `CREDITS.md` is
  the Unsplash attribution.
