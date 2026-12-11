# Deploy — VPS + Cloudflare Tunnel

Demo: https://demo-bora-brasil.shamim.dev
Server: `vps-66ee41bb`, Ubuntu 26.04, Docker 29 + Compose v5.

Single directory, no build step, no copy step:

```
/opt/sideprojects/bora-brasil/
  src/                  git clone — mounted read-only as the web root
  src/deploy/compose.yaml
  src/deploy/nginx.conf
  src/deploy/.env       TUNNEL_TOKEN, mode 600, gitignored
```

Nothing listens on the internet. `tunnel` dials out to Cloudflare; `web` publishes
only on `127.0.0.1:8080` for local `curl`. No firewall rule, no certbot.

## Update

From `/opt/sideprojects/bora-brasil`:

```bash
git -C src pull --ff-only && docker compose -f src/deploy/compose.yaml up -d
```

That's it. Content is bind-mounted, so `up -d` is usually a no-op — keep it in the
line so a `compose.yaml` or `nginx.conf` change gets picked up too.

There is deliberately **no cron and no auto-deploy**: menu syncs land in git hourly,
the VPS sees them on the next manual pull.

## First setup

```bash
sudo mkdir -p /opt/sideprojects/bora-brasil && sudo chown deploy:deploy /opt/sideprojects/bora-brasil
cd /opt/sideprojects/bora-brasil
git clone git@github.com:shmmdev/bora-brasil.git src
cp src/deploy/.env.example src/deploy/.env   # then paste TUNNEL_TOKEN
chmod 600 src/deploy/.env
docker compose -f src/deploy/compose.yaml up -d
```

The clone authenticates with the read-only deploy key `~/.ssh/bora_deploy`
(repo → Settings → Deploy keys). It cannot push; the hourly menu sync pushes from
GitHub Actions with its own `GITHUB_TOKEN`.

## What is hidden, and why

The web root is the clone, so nginx hides the repo internals by path:

| path | response |
|---|---|
| `/.git/…`, `/.env`, `/.gitignore` | `403` |
| `/scripts/`, `/deploy/` | `404` |
| `/AGENTS.md`, `/README.md` | `404` |
| everything else (`/CREDITS.md` included) | served |

`403` for dotfiles comes from `location ~ /\.`; the rest are explicit `return 404`.
The distinction matters only cosmetically — neither is indexable.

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
curl -s -o /dev/null -w '%{http_code}\n' https://demo-bora-brasil.shamim.dev/.git/config       # 403
curl -s -o /dev/null -w '%{http_code}\n' https://demo-bora-brasil.shamim.dev/scripts/check.mjs  # 404
curl -s -o /dev/null -w '%{http_code}\n' https://demo-bora-brasil.shamim.dev/data/menu.json     # 200
```

`menu.json` at 200 is the meaningful one: the menu is fetched client-side, so a bad
path or MIME type shows as an empty menu, not a broken page.

`X-Robots-Tag: noindex` is a demo-host decision — remove it from `deploy/nginx.conf`
when this moves to the real domain, or the production site will be invisible.

## Known gaps

- `sitemap.xml`, `robots.txt` and canonical/`og:url` still name `borabrasil.co.uk`.
  Harmless on a demo; wrong once the real host is decided.
- `nginx:alpine` floats. Deliberate — nothing to rebuild when content changes. Pin to
  an exact tag the day rollbacks need to be reproducible.
- The compose volume paths are absolute, so this file is specific to this box. Fine
  for one VPS; a second host needs the paths edited.
