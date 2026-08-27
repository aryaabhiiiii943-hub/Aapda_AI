# Deploying the dashboard

Twenty minutes. Do it before adding features, not after — a deployed URL that
works is worth more than a local one that works plus a feature.

---

## 1 · Commit the branch

```
cd C:\Users\KIIT\cowork\Aapda_AI
git add .
git status
```

**Read the status before committing.** You want to see `src/api.js`,
`src/useIncidents.js`, `src/OperatorActions.jsx`, `src/TriageQueue.jsx`,
`src/IncidentMap.jsx`, `src/App.jsx` and this file. You should **not** see
`node_modules` or `dist`.

```
git commit -m "Wire dashboard to backend: live incidents, triage queue, operator actions"
git push -u origin backend-integration
```

Pushing the **branch**, not main. Your teammate reviews a pull request rather
than finding his dashboard rewired.

---

## 2 · Create the static site on Render

Render → **New** → **Static Site** → connect the `Aapda_AI` repo.

| Field | Value |
|---|---|
| Branch | `backend-integration` |
| Build command | `npm install && npm run build` |
| Publish directory | `dist` |

Add one environment variable:

```
VITE_API_URL = https://aapdaai-backend.onrender.com
```

**It must be set at build time, not runtime.** Vite bakes `VITE_*` variables
into the bundle when it builds — setting it afterwards does nothing until you
redeploy.

---

## 3 · Check it

Open the URL Render gives you. Log in as a Management Member. You should land
on **Triage** with real incidents.

If the list is empty but the page works, the backend has no incidents — run
`POST /demo/simulate?clear=true` in the backend's `/docs`.

If you get a blank page, open the console (F12). It'll be one of two things:

- **CORS** — the backend already allows any `*.onrender.com` origin, so this
  shouldn't happen. If it does, tell me the exact origin in the error.
- **A build error** — Render's deploy log will name the file.

---

## 4 · Two things that will look like bugs and aren't

**The first load takes ~50 seconds.** The backend's free instance sleeps after
15 minutes idle. The dashboard shows "starting the server" rather than an
error, but it's still 50 seconds. **Open the site a minute before you present.**

**The map is still two hardcoded pins.** `IncidentMap.jsx` is written and not
wired in — every incident now carries real coordinates, so it's a small change
whenever you want it.

---

## 5 · What's deployed where, once this is done

```
Backend    https://aapdaai-backend.onrender.com     web service + Postgres
Dashboard  https://<name>.onrender.com               static site
WhatsApp   +1 555 663-4460                            → backend /webhook
```

Nothing runs on your laptop. That's the point.

---

## Before the 29th

- [ ] Deployed dashboard opens and shows live incidents
- [ ] A WhatsApp message appears on it within 10 seconds
- [ ] `POST /demo/simulate?clear=true` run on the live backend
- [ ] Officer's phone has messaged the WhatsApp number **that day** (24-hour window)
- [ ] Both URLs opened a minute before presenting, so neither is asleep
- [ ] Someone other than you has opened the dashboard and logged in
