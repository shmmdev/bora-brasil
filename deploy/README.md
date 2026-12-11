# Deploy — VPS + Cloudflare Tunnel

Live: https://borabrasil.co.uk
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
only on `127.0.0.1:8080` for local `curl`. No firewall rule, no certbot — TLS is
Cloudflare's edge.

## Update

From `/opt/sideprojects/bora-brasil`:

```bash
git -C src pull --ff-only && docker compose -f src/deploy/compose.yaml up -d
```

That's it. Content is bind-mounted, so `up -d` is usually a no-op. **When
`compose.yaml` or `nginx.conf` changed**, use `up -d --force-recreate` instead —
`nginx.conf` is a single-file bind mount, and a rewritten file can leave the container
pointing at the old inode. Static content needs neither: nginx reads from the directory.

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
borabrasil.co.uk      →  http://web:80
www.borabrasil.co.uk  →  http://web:80   (optional; nginx 301s it to apex)
```

`web:80` is the compose service name — cloudflared resolves it on the compose
network. Not `localhost`, not `127.0.0.1`. No host override is set, so nginx receives
the real `Host` header — that is what makes the `server_name` blocks work.

## Verify

```bash
curl -sI https://borabrasil.co.uk/ | grep -i -E 'HTTP|content-type|server'
curl -s -o /dev/null -w '%{http_code}\n' https://borabrasil.co.uk/.git/config       # 403
curl -s -o /dev/null -w '%{http_code}\n' https://borabrasil.co.uk/scripts/check.mjs  # 404
curl -s -o /dev/null -w '%{http_code}\n' https://borabrasil.co.uk/data/menu.json     # 200
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://www.borabrasil.co.uk/  # 301 apex
```

`menu.json` at 200 is the meaningful one: the menu is fetched client-side, so a bad
path or MIME type shows as an empty menu, not a broken page.

The site is indexable now — the `X-Robots-Tag: noindex` demo header was removed when
the real domain went live. Do not re-add it: it would make production invisible.

## Known gaps

- Prices are still estimates and `hours.json` is `confirmed: false`. Both are now
  publicly indexable — worth resolving before submitting the sitemap to Search Console.
- `nginx:alpine` floats. Deliberate — nothing to rebuild when content changes. Pin to
  an exact tag the day rollbacks need to be reproducible.
- The compose volume paths are absolute, so this file is specific to this box. Fine
  for one VPS; a second host needs the paths edited.
