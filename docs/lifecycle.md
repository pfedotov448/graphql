# Project Life Cycle

This is the practical map of the project: what happens in which order, what "done" looks like at each step, and how to check it. The [project plan](README.md) explains the six stages; this document ties them into a single life cycle from an empty folder to a submitted project.

## 1. The big picture

```text
Browser (username/email + password)
   │
   ▼
auth.js ──api.signIn()──► POST /api/auth/signin        (HTTP Basic, Base64)
   │                          │
   │                          ▼
   │                       JWT token ──► state.jwt (memory only)
   ▼
profile.js ──api.fetchGraphQL()──► POST /api/graphql-engine/v1/graphql (Bearer JWT)
   │                                   │
   │                                   ▼
   │                    user + transaction(type: xp) + result → user
   ▼
charts.js ── group by day / project ──► two SVG charts
   │
   ▼
ui.js ── showProfile() after login, showLogin() on logout / expiry
```

## 2. Life cycle at a glance

| Phase | Goal | Done when | Main files |
| --- | --- | --- | --- |
| 0. Prepare | Understand the task | Metrics and charts chosen | `docs/instruction.md` |
| 1. Setup | A page opens locally | Login form renders | `index.html`, `styles.css` |
| 2. Login | Get a JWT | Username and email both work | `src/auth.js`, `src/api.js` |
| 3. GraphQL | Fetch the data | Basic, argument, and nested queries work | `src/api.js`, `src/profile.js` |
| 4. Profile | Show three metrics | Loading, error, and "No data" handled | `src/profile.js`, `src/ui.js` |
| 5. Charts | Visualise the data | Two different SVG charts render | `src/charts.js` |
| 6. Deploy | Publish the site | HTTPS URL opens and assets load | GitHub Pages / Netlify |
| 7. Maintain | Iterate safely | Change → test → push → verify | git + hosting |

## 3. Phase 0 — Prepare

1. Read the [assignment](instruction.md) once, without coding.
2. Choose three metrics (this project uses username, total XP, and audit ratio) and two different charts (cumulative XP over time, XP by project).
3. Write down the two endpoints:
   - `POST https://platform.zone01.gr/api/auth/signin`
   - `POST https://platform.zone01.gr/api/graphql-engine/v1/graphql`
4. Log in to the platform, open GraphiQL, and confirm the field names you plan to use (`auditRatio`, `transaction`, `object`, `result`).

**Check:** you can explain in one sentence what the page shows after login.

## 4. Phase 1 — Project setup

1. Create the folder you will publish, with `index.html` and `styles.css`.
2. Add a login form (identifier + password), a hidden profile section with three metrics, a logout button, and containers for two charts.
3. Load the entry point as an ES module: `<script type="module" src="./src/main.js"></script>`.
4. Serve the folder over HTTP — ES modules do not work from `file://`:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

**Done when:** the page opens, the CSS loads, and the form is visible before login.
**Common error:** a blank page opened via `file://` — always use a local HTTP server.

## 5. Phase 2 — Login and logout

1. Build the string `identifier:password`, encode it in Base64, and send it as `Authorization: Basic <value>`.
2. On success, store the JWT **in memory** (`state.jwt`), clear the password field, and show the profile.
3. Map failures to clear messages: wrong credentials, server error (`5xx`), network error, malformed token.
4. On logout, clear the JWT, abort any in-flight request, hide the profile, and show the form again.
5. When GraphQL returns `401`/`403`, treat the session as expired and return to the form.

**Done when:** a username and an email both log in, a wrong password shows a clear message, and logout restores the form.

## 6. Phase 3 — GraphQL queries

1. Send a `POST` with a JSON body `{ "query": "..." }` and the headers `Content-Type: application/json` and `Authorization: Bearer <JWT>`.
2. Use all three required forms:
   - **Basic:** `user { id login auditRatio }`
   - **With arguments:** `transaction(where: { type: { _eq: "xp" } }, order_by: { createdAt: asc }) { amount createdAt objectId }`
   - **Nested:** `result { id user { id login } }`
3. Fetch project names with `object(where: { id: { _in: [...] } })`; if that request fails, fall back to `Project #id` labels.
4. Handle transport errors, the GraphQL `errors` array, and a missing `data` object.

**Done when:** the app can fetch the current user, XP transactions, and project names, and shows a readable error when a request fails.

## 7. Phase 4 — Profile

1. Show a `Loading profile…` status while the GraphQL requests run.
2. Fill three metrics: the username, the total XP (the sum of `amount` over the XP transactions, labelled `XP`), and the audit ratio (two decimals, or `No data`).
3. On failure, keep the logout button usable and show a readable error in the status line.
4. Check that the form and the profile stay readable on a narrow screen and are usable with a keyboard.

**Done when:** three labelled metrics appear, and loading, errors, and missing data are all clearly communicated.

## 8. Phase 5 — SVG charts

1. Reuse the exact same XP transactions that produce the total XP.
2. **Line chart (cumulative XP over time):** group by day, sum each day, sort ascending, compute a running total, and draw a `<polyline>`. A single day becomes a point.
3. **Bar chart (XP by project):** group by `objectId`, sum each group, sort descending, and draw `<rect>` bars with labels.
4. Give each `<svg>` a `viewBox` and a `<title>`, label the axes or units, and show a message when there is no data. Handle equal or zero values.
5. Cross-check: the last point of the line chart equals the total XP, and a few bars match the source records.

**Done when:** two different charts render from real data and degrade gracefully when data is missing.

## 9. Phase 6 — Deploy

1. Push the project to GitHub:

```bash
git add -A
git commit -m "Describe the change"
git push github main
```

2. On GitHub: **Settings → Pages → Deploy from a branch → `main` → `/(root)`**, then save.
3. Keep `.nojekyll` in the root and use relative paths (`./styles.css`, `./src/main.js`).
4. Wait for the build, then open the site in a private window.

Verify from the terminal:

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://pfedotov448.github.io/graphql/
# 200

curl -sSI https://pfedotov448.github.io/graphql/src/main.js | grep -i content-type
# content-type: application/javascript
```

**Done when:** the HTTPS URL returns `200`, the JS loads with an `application/javascript` MIME type, and login works on the published site.

**If the site returns 404:** check that Pages is enabled for `main` / `(root)`, that a build actually ran (the Pages settings show "Your site is live at …"), and try a private window to bypass the CDN cache.

## 10. Phase 7 — Maintain and iterate

Every later change follows the same short loop:

1. Edit the code.
2. Check the syntax and run the app locally.
3. Commit and push.
4. Wait for the hosting provider to rebuild.
5. Verify the published site.

```bash
for f in src/*.js; do node --check "$f"; done
python3 -m http.server 8000
git add -A && git commit -m "..." && git push github main
```

## 11. Definition of Done (submission)

- [ ] Login works with both a username and an email.
- [ ] Invalid credentials show a clear error message.
- [ ] Logout clears the session and restores the login form.
- [ ] The app uses a basic query, a query with arguments, and a nested query.
- [ ] The profile displays three metrics for the current user.
- [ ] The statistics section displays at least two different SVG charts.
- [ ] The published site opens over HTTPS and its assets load.
- [ ] The public URL is attached to the project submission.

## 12. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Blank page locally | Opened via `file://` | Serve over HTTP |
| Login button does nothing | JS failed to load | Check the console and the module paths |
| `SIGN_IN_FAILED` | Wrong identifier or password | Re-check the credentials |
| `SESSION_EXPIRED` | JWT expired or invalid | Log in again |
| Empty profile | JWT not sent | Check the `Authorization: Bearer` header |
| Charts missing | No transactions or null `objectId` | Show the empty-state message |
| Site returns 404 | Pages not built or wrong branch/path | Enable Pages, push a commit, wait for the build |
| Assets 404 on the site | Absolute paths | Use `./` relative paths |
| JS blocked on the site | Wrong MIME type | Serve `.js` as `application/javascript`; keep `.nojekyll` |

## 13. Glossary

- **JWT** — a signed token returned by the sign-in endpoint; sent as `Authorization: Bearer <token>`.
- **Basic auth** — `Authorization: Basic <base64(identifier:password)>`.
- **GraphQL** — a query language for APIs; the app sends one `query` string per request.
- **Nested query** — a query that requests related objects, e.g. `result { user { login } }`.
- **SVG** — vector graphics in the DOM; the charts are built with `<polyline>` and `<rect>`.
- **`viewBox`** — the internal coordinate system of an `<svg>`, which makes the chart scale.
- **ES module** — a JavaScript file loaded with `<script type="module">` and `import`/`export`; must be served over HTTP.
- **MIME type** — the `Content-Type` header; browsers only run modules served as `application/javascript`.
- **CORS** — the browser rule that blocks cross-origin requests the server does not allow.
