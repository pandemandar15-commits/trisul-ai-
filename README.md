# Trisul AI

This repository contains the **Trisul AI** self‑learning analytical intelligence front end and a tiny Node.js static server with optional security.

The application is a single page React component (`trisul-ai.jsx`) that runs entirely in the browser. The server (`server.mjs`) simply delivers the static files and (optionally) enforces a token check and security headers.

## Features

- No build step required – the browser transpiles JSX via Babel.
- Offline fallback when the Anthropic API is unreachable.
- Access control via `TRISUL_SECRET` token.
- Security headers (CSP, X-Frame-Options, nosniff).
- Easy to serve from any static host, or run via Docker/Node.

## Deployment options

### 1. Static hosting (GitHub Pages / Netlify / Vercel)

1. Create a GitHub repository and push this project:
   ```powershell
   cd "C:\Users\Mandar's Think Pad\Desktop\Project"
   git init
   git add .
   git commit -m "initial commit"
   git remote add origin https://github.com/<you>/trisul-ai.git
   git push -u origin main
   ```
2. Enable **GitHub Pages** in the repository settings (branch `main`, root). You can also drag the folder into Netlify or Vercel – they will automatically publish.
3. The site will be available over HTTPS at `https://<you>.github.io/trisul-ai` (or your Netlify/Vercel URL).

> **Note:** static hosting does *not* enforce the secret token. Anyone with the URL can open the app and inspect the JS. Use container deployment (below) if you need to restrict access.

### 2. Container deployment (recommended for security)

A lightweight Docker container is included. Build and run locally:

```powershell
cd "C:\Users\Mandar's Think Pad\Desktop\Project"
docker build -t trisul-ai:latest .
docker run --rm -p 3000:3000 -e TRISUL_SECRET="$(openssl rand -hex 16)" trisul-ai:latest
```

Push the image to a registry (Docker Hub, GitHub Container Registry) and deploy to any cloud container service (AWS ECS/EKS, Azure Container Instances, Google Cloud Run, Fly.io, Render, etc.).

Each request must include the secret token (`X-Access-Token` header or `?token=` query). Run behind HTTPS and a firewall.

### 3. Short‑term public access via ngrok

1. Start the server with a strong secret:
   ```powershell
   $env:TRISUL_SECRET='supersecret'; .\node-v20.11.1-win-x64\node.exe server.mjs
   ```
2. Run ngrok:
   ```powershell
   .\ngrok\ngrok.exe http 3000
   ```
3. Visit the generated HTTPS URL and append `?token=supersecret` to the path.

## Security recommendations

- **Change the default secret.** Never use `changeme` in production.
- **Run over HTTPS** (ngrok provides it, container hosts typically provide it automatically).
- **Restrict inbound traffic** to trusted IPs and close ports when not in use.
- **Monitor** and rotate the secret periodically.
- **Do not store sensitive API keys** in the frontend; the current design requires API access from the browser.

## Development

You can edit `trisul-ai.jsx` directly and refresh the page. No compilation necessary.

The server is intentionally minimal – you can replace it with any static file server or CDN.

## GitHub Actions (automatic Pages deploy)

A workflow is included that will deploy `main` to GitHub Pages whenever you push.

---

This repository is ready to be deployed end‑to‑end. Follow the instructions above to put the app online securely and start using it from any device.