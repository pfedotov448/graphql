# Stage 6. Deployment and verification — implementation notes

The goal of this stage is to **publish the site over HTTPS** and pass the
submission checklist from the [original assignment](../instruction.md), making
sure every feature works on the deployed version.

> Important: only the project owner can create a hosting account and obtain the
> final public URL. Everything needed for publishing is **prepared** in the
> repository (see below), and the publishing steps themselves are in section 3.
> After publishing, all that remains is to put the URL into the submission.

---

## 1. Preparing for publication (what was done)

### 1.1. Relative asset paths — verified

In `index.html` the assets are linked **relatively**:

```html
<link rel="stylesheet" href="./styles.css">
<script type="module" src="./src/main.js"></script>
```

This matters for GitHub Pages, where a project site is served at
`https://<user>.github.io/<repo>/`: the relative path `./styles.css` becomes
`/repo/styles.css` and works. An absolute path like `/styles.css` would break.
**Check passed** — there are no absolute paths.

### 1.2. No secrets — verified

- No JWT literals (the `eyJ...` prefix) in `index.html`, `src/*.js` files, `styles.css`.
- No hard-coded passwords.
- No `localhost` references in the application code.

The JWT is created only during login and kept **in memory** (`jwt` state), never
written to files or the repository. The password is entered by the user and
immediately encoded into a Basic header for the request — it is not stored.

### 1.3. Local asset loading check — passed

A static server was started and the responses were checked:

```bash
python3 -m http.server 8791 --bind 127.0.0.1
```

| File | HTTP status |
| --- | --- |
| `index.html` | 200 |
| `src/main.js` | 200 |
| `src/api.js` | 200 |
| `styles.css` | 200 |

The links in the served HTML are relative too — everything loads correctly.

### 1.4. Added configuration files

- **`netlify.toml`** (in the root) — `publish = "."`, serving the static files
  from the repository root with no build step.
- **`.nojekyll`** (in the root) — disables Jekyll processing on GitHub Pages so
  files/folders are served as-is.

---

## 2. Choosing a provider and publishing

Any free static hosting will do. Below are three working options.

### Option A. Netlify (simplest)

1. Go to netlify.com → **Add new site → Deploy manually** and drag the folder
   containing `index.html`, the `src/` folder, and `styles.css` (or connect the
   git repository — then `netlify.toml` is applied automatically).
2. The provider will give you an **HTTPS address** like `https://<name>.netlify.app`.

### Option B. GitHub Pages

1. Push the project to a repository on GitHub.
2. **Settings → Pages → Build and deployment → Deploy from a branch** →
   branch `main`, folder **/ (root)** → Save.
3. The site opens at `https://<user>.github.io/<repo>/` (HTTPS automatically).
   The `.nojekyll` file is already added and the relative paths work.

### Option C. Vercel

1. Import the repository, Framework Preset — **Other** (pure static).
2. The provider will give you an HTTPS address like `https://<name>.vercel.app`.

After publishing, **save the public URL** — it is needed for the submission.

---

## 3. CORS and network requests

The app makes requests to another domain — `https://platform.zone01.gr`
(authentication and GraphQL). The browser applies the **CORS** policy, so the
Zone01 server must allow our origin. In practice this API is designed for such
client applications and does allow CORS.

If requests fail on the **deployed** site while everything works locally:

1. Open **DevTools → Network**, find the request to `platform.zone01.gr`.
2. Check the response status or the CORS error in the **Console**.
3. This is a server-side restriction (it cannot be fixed on the client alone) —
   verify that the domain/path are correct and that the token is sent in the
   `Authorization: Bearer ...` header.

---

## 4. Post-publication check (submission checklist)

Open the published **HTTPS address in a private browser window** and go through
the items.

| Checklist item | Status | Where it is implemented |
| --- | --- | --- |
| Login works with both username and email | ✅ in code | `identifier:password` is sent in the Basic header (stage 2) |
| Invalid credentials → clear error | ✅ in code | `!response.ok` handling, error text (stage 2) |
| Logout clears the session and returns the login form | ✅ in code | the logout handler (resets `jwt`, clears charts) |
| Basic, nested and argument queries are used | ✅ in code | `user`, `result { user }`, `transaction(where/order_by)` (stage 3) |
| Profile shows 3 metrics | ✅ in code | login, total XP, audit ratio (stage 4) |
| Statistics section: ≥ 2 different SVG charts | ✅ in code | line over time + bars by project (stage 5) |
| Site opens over HTTPS and assets load | ⏳ after publishing | requires publishing to a host |

Every code-dependent item is **already done and verified locally**. The last
item remains — the actual HTTPS publication.

---

## 5. What the project owner still needs to do

1. Choose a provider (Netlify / GitHub Pages / Vercel) — see section 2.
2. Publish the project and wait for the HTTPS address.
3. Open the address in a **private window** and run the checklist from section 4:
   - log in with the username, log out;
   - log in with the email;
   - enter a wrong password and see the error message;
   - make sure 3 metrics and 2 charts are visible;
   - check that `src/main.js` (and the modules imported from `src/`) and
     `styles.css` loaded (Network → 200).
4. **Save the public URL** — it goes into the submission.

---

## 6. Summary

- Publication is prepared: `netlify.toml`, `.nojekyll`, relative paths, and no
  secrets.
- The local asset check passed (all 200).
- All software checklist items were completed in stages 2–5.
- The final step of stage 6 is publishing to a host and getting an HTTPS URL
  (an action for the account owner).

Next: submit the project — attach this URL and the completed checklist.

