# Zone01 Profile

A single-page app that logs in to the [Zone01](https://platform.zone01.gr) platform and displays your school profile and XP statistics. Built with plain HTML, CSS, and JavaScript (native ES modules) — no frameworks and no build step.

**Live demo:** https://pfedotov448.github.io/graphql/

## What it does

- **Login** with a username or an email using HTTP Basic auth; the returned JWT is kept in memory only.
- **Clear error messages** for invalid credentials, server errors, network failures, and malformed tokens.
- **Logout** clears the session, cancels in-flight requests, and restores the login form.
- **Three profile metrics:** username, total XP, and audit ratio.
- **Two SVG charts:** cumulative XP over time (line) and XP per project (horizontal bars), each with a title, axis labels, and an empty-state message.
- **Session expiry:** a `401`/`403` from GraphQL returns the user to the login form.

## Tech stack

| Area | Used |
| --- | --- |
| Markup | HTML5 (`index.html`) |
| Styling | CSS (`styles.css`) |
| Logic | JavaScript ES modules (`src/`) |
| Data | GraphQL over `fetch` |
| Auth | JWT + HTTP Basic |
| Charts | Hand-written SVG |
| Hosting | GitHub Pages (`netlify.toml` also included) |

## Project structure

```text
index.html        login form + profile sections
styles.css        layout and chart styling
netlify.toml      static hosting config (no build step)
.nojekyll         stops GitHub Pages from running Jekyll
src/
  main.js         entry point: initAuth()
  config.js       Zone01 endpoint URLs
  state.js        in-memory JWT + request controller
  dom.js          cached DOM references
  api.js          fetchGraphQL() and signIn()
  ui.js           showLogin() / showProfile()
  charts.js       data grouping + SVG chart rendering
  profile.js      loadProfile(): query, metrics, charts
  auth.js         login/logout event handlers
docs/             project plan, notes, and life cycle
```

Module dependency direction (no cycles):

```text
config, state, dom → api → charts → ui → profile → auth → main
```

## Run locally

ES modules do not work from `file://`, so serve the folder over HTTP:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Any static server works (for example `npx serve .`).

## Deploy

- **GitHub Pages:** Settings → Pages → *Deploy from a branch* → `main` → `/(root)`. The `.nojekyll` file is already included. The site is published at https://pfedotov448.github.io/graphql/.
- **Netlify:** import the repository and set the publish directory to `.` (see `netlify.toml`). There is no build command.

Because the app uses relative paths (`./styles.css`, `./src/main.js`), it works under any URL prefix, including `/<repository>/`.

## GraphQL queries used

The app uses all three query forms required by the assignment:

1. **Basic query** — `user { id login auditRatio }`.
2. **Query with arguments** — `transaction(where: { type: { _eq: "xp" } }, order_by: { createdAt: asc })` and `object(where: { id: { _in: [...] } })` for project names.
3. **Nested query** — `result { id user { id login } }`.

## Documentation

- [docs/README.md](docs/README.md) — project plan with six stages.
- [docs/lifecycle.md](docs/lifecycle.md) — end-to-end development life cycle.
- [docs/instruction.md](docs/instruction.md) — the original assignment.
- Implementation notes: [GraphQL](docs/03-graphql/explanation.md), [SVG charts](docs/05-svg-charts/description.md), [deployment](docs/06-deployment/description.md).

## Submission status

- [x] Login works with both a username and an email, with clear error messages.
- [x] Logout restores the login form and clears the session.
- [x] The app uses a basic query, a query with arguments, and a nested query.
- [x] The profile displays three metrics for the current user.
- [x] The statistics section displays two different SVG charts.
- [x] The site is published over HTTPS: https://pfedotov448.github.io/graphql/
