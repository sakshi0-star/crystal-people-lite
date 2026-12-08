# Crystal People Lite

Monthly performance check-in app (React + TypeScript + Vite + Tailwind).
Manager view with AI HR assistant and consistency check, employee view with AI trend summary.

## Run locally
```
npm install
npm run dev
```

## AI modes
- **Demo mode (default):** no key needed, built-in rule-based responses.
- **Gemini mode:** copy `.env.example` to `.env` and set `VITE_GEMINI_API_KEY`.
  Note: any `VITE_` key is shipped inside the public bundle. Restrict the key (HTTP referrer) in Google AI Studio.

## Deploy
Push to `main`; the workflow in `.github/workflows/deploy.yml` publishes to GitHub Pages.
In the repo: Settings → Pages → Source: **GitHub Actions**.
Optional: Settings → Secrets → Actions → add `VITE_GEMINI_API_KEY`.
