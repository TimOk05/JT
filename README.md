# JT the Barber

Independent website concept for JT at HQ London Hair Studio.

Use Node.js 22. Run `npm ci`, `npm run build` and `npm run dev`. Open http://127.0.0.1:43818/JT/. Use `JT_PORT` to change the preview port. Run `npm test` for Chromium checks and `npm run copycheck` to review the en-GB copy. If Chromium is missing, install it with `npx playwright install chromium`.

GitHub Actions publishes the files in `dist/`. The enquiry preview and copy action run in the browser. See [DEMO-HANDOFF.md](DEMO-HANDOFF.md) for sources, evidence and publication details.
