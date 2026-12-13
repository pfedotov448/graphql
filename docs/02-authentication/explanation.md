# Code walkthrough: authentication and the JWT (stage 2)

This file explains how the app obtains a JWT token, why every later request depends on it, and what the login code actually does. The code lives in `src/api.js` (`signIn`), `src/auth.js` (`handleLogin`, `handleLogout`), and `src/state.js` (where the token is stored).

---

## 1. Why the app needs a token at all

HTTP is **stateless**: the server does not remember the previous request. Every GraphQL request arrives as a stranger, so the server needs proof of who is asking. On Zone01 the data is tied to the **owner of the token** — without a valid token the GraphQL endpoint replies `401`/`403` instead of data.

The naive alternative is to send the username and password with every request. That is a bad idea:

- the password would travel over the network again and again;
- the app would have to keep the password in memory for the whole session;
- a leaked password compromises the account permanently, while a token can expire.

So the flow is: **exchange the credentials for a token once, then send only the token**.

A useful analogy: sign-in is the passport office, the JWT is the passport, and every GraphQL request is border control. The passport office sees your password once; the border guard only checks the passport.

---

## 2. What a JWT is

**JWT** stands for **JSON Web Token**. It is a compact string made of three Base64URL parts separated by dots:

```text
eyJhbGciOiJIUzI1NiJ9 . eyJzdWIiOiI0MiIsImxvZ2luIjoicGZlZG90b3Y0NDgiLCJleHAiOjE3NjU1OTY0MDB9 . 5v3J9m1oQ2...
      header                              payload                                      signature
```

- **Header** — describes the token, for example `{"alg":"HS256","typ":"JWT"}`.
- **Payload** — the claims (facts about the user), for example:

```json
{
  "sub": "42",
  "login": "pfedotov448",
  "iat": 1765510000,
  "exp": 1765596400
}
```

  `sub` is the subject (user id), `login` is the username, `iat` is the issue time and `exp` is the expiry time — both in Unix seconds.
- **Signature** — a cryptographic signature over the header and payload, created with a secret key that only the server knows.

Three properties matter in practice:

1. **The payload is readable, not encrypted.** Base64 is encoding, not encryption. Anyone who holds the token can decode the payload. Never put a password or another secret inside a JWT.
2. **The token cannot be forged.** Changing a single character breaks the signature, and the server rejects the token.
3. **The token is self-contained and expires.** The server can tell who you are from the token itself, and after `exp` it stops accepting it (`401`/`403`).

The app does **not** verify the signature — that is the server's job. It only checks that the string looks like a JWT (three Base64URL segments):

```js
if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
  throw new Error('INVALID_TOKEN');
}
```

In the regular expression, `[\w-]+` means "letters, digits, underscore or hyphen" (the Base64URL alphabet), and `\.` are the two literal dots.

## 3. Where the token comes from

The address is defined once in `src/config.js`:

```js
export const SIGNIN_URL = 'https://platform.zone01.gr/api/auth/signin';
```

The app sends:

```http
POST /api/auth/signin
Authorization: Basic <base64(identifier:password)>
```

- There is **no JSON body** — the credentials travel in the `Authorization` header.
- **Basic** is a standard HTTP scheme: the word `Basic`, a space, then Base64 of `identifier:password`.
- `identifier` can be either a username or an email — the platform accepts both in the same field.
- Base64 here is only an encoding, not protection. **HTTPS** is what protects the credentials in transit.

On success the server returns `200 OK` and the JWT itself (sometimes as a plain string, sometimes as a JSON string with quotes). On wrong credentials it returns `401` (or `400`); a `5xx` means the platform is having problems.

Why exchange credentials for a token at all? Because then the password is used exactly once, is never stored in the app, and is never sent to the GraphQL endpoint. The token, unlike the password, has a limited lifetime.

---

## 4. `signIn` step by step

```js
export async function signIn(identifier, password) {
  const bytes = new TextEncoder().encode(`${identifier}:${password}`);
  const credentials = btoa(
    Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''),
  );

  const response = await fetch(SIGNIN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
    },
  });

  if (!response.ok) {
    const error = new Error('SIGN_IN_FAILED');
    error.status = response.status;
    throw error;
  }

  const body = (await response.text()).trim();
  const token = body.startsWith('"') ? JSON.parse(body) : body;

  if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
    throw new Error('INVALID_TOKEN');
  }

  return token;
}
```

What each block does:

1. **Build the credentials.** `TextEncoder` converts the string to UTF-8 bytes, the bytes are mapped to characters, and `btoa` encodes them in Base64. This is done instead of `btoa(identifier + ':' + password)` because `btoa` throws on characters outside Latin-1 — this version survives non-ASCII passwords.
2. **Send the request.** `POST` to `SIGNIN_URL` with only the `Authorization` header. `fetch` rejects on a network failure (no connection, DNS, CORS), and that rejection propagates to the caller.
3. **Check the status.** Any non-2xx response becomes an `Error('SIGN_IN_FAILED')` with the HTTP code saved in `.status`. The caller needs that number to tell "wrong password" (`4xx`) from "platform is down" (`5xx`).
4. **Read the body as text, not JSON.** The endpoint may return a bare token, so `response.text()` is safer; `.trim()` removes surrounding whitespace and newlines.
5. **Handle the quoted form.** If the body starts with `"`, it is a JSON string and `JSON.parse` unwraps it; otherwise the body is already the token.
6. **Validate the shape.** A malformed response (for example an HTML error page that still returned `200`) is rejected as `INVALID_TOKEN` instead of being stored as a "token".
7. **Return the token.** Storing it is the caller's job — see the next section.

## 5. What happens after `signIn`: `handleLogin`

```js
const identifier = dom.identifierInput.value.trim();
const password = dom.passwordInput.value;

if (!identifier || !password) {
  dom.loginStatus.textContent = 'Enter your username or email and password.';
  return;
}

dom.loginButton.disabled = true;
dom.loginStatus.textContent = 'Logging in…';

try {
  const token = await signIn(identifier, password);
  state.jwt = token;
  dom.loginForm.reset();
  dom.loginStatus.textContent = '';
  showProfile();
  await loadProfile();
} catch (error) {
  // Error messages are mapped here — see section 9.
} finally {
  dom.loginButton.disabled = false;
}
```

- Only the identifier is trimmed: spaces can be meaningful inside a password.
- The empty check runs **before** any network request, so an incomplete form never reaches the server.
- Disabling the button prevents a double submit; the `role="status"` paragraph announces progress to screen readers.
- The token is saved in `state.jwt` **before** `loadProfile()` runs, because the GraphQL request reads it from there.
- `dom.loginForm.reset()` clears the password field after a successful login.
- `finally` re-enables the button on every path, including errors.

---

## 6. Where the token is stored

```js
// src/state.js
export const state = {
  jwt: null,
  profileRequest: null,
};
```

- `state` is a single shared object imported by `api.js`, `auth.js`, `profile.js`, and `ui.js`. Writing `state.jwt = token` makes the token visible to every module without passing it through function arguments.
- The token lives **in memory only**. A page refresh or a closed tab loses it, and the user logs in again — exactly what stage 2 allows.
- It is deliberately **not** written to `localStorage` or `sessionStorage`. A persisted token is readable by any script on the origin and survives longer, which increases the damage of an XSS bug. Memory storage plus a short session is simpler and safer for this app.
- `profileRequest` is unrelated to the token: it holds the `AbortController` used to cancel an in-flight profile request on logout.

---

## 7. How the token is used: `Authorization: Bearer`

Every GraphQL request sends the token in a header (`src/api.js`):

```js
headers: {
  'Content-Type': 'application/json',
  Authorization: `Bearer ${state.jwt}`,
},
```

The two schemes have different jobs:

| Scheme | Used for | Proves |
| --- | --- | --- |
| `Basic` | the sign-in request only | "here is my password" |
| `Bearer` | every GraphQL request | "here is the token I was given" |

The app treats the token as an **opaque string** — it never decodes the payload or checks `exp` itself. The server verifies the signature and the expiry on every request and returns only the data of the token owner.

If the token is missing, expired, or invalid, the server answers `401`/`403`. `fetchGraphQL` converts that into `Error('SESSION_EXPIRED')`, and `loadProfile` reacts by returning the user to the login form:

```js
if (error.message === 'SESSION_EXPIRED') {
  showLogin('Your session has expired. Please log in again.');
  return;
}
```

---

## 8. Expiry, logout, and session reset

The lifetime is decided by the server through the `exp` claim. The app does not run a timer; it simply discovers the expiry when the next request fails.

Logout (`src/auth.js`) does three things:

```js
function handleLogout() {
  state.profileRequest?.abort();
  state.profileRequest = null;
  showLogin('');
}
```

1. Abort any in-flight profile request. The pending `fetch` rejects with `AbortError`, and `loadProfile` ignores that error instead of showing a message.
2. Forget the controller.
3. Call `showLogin('')`, which clears the session and restores the form:

```js
export function showLogin(message = '') {
  state.jwt = null;
  // metrics reset to "—", charts cleared
  dom.profileSection.hidden = true;
  dom.loginSection.hidden = false;
  dom.loginStatus.textContent = message;
  dom.identifierInput.focus();
}
```

After logout there is no token left in memory, so even a response that arrived late could not be used to load data.

## 9. Error handling at a glance

| Situation | Thrown / status | Message next to the form |
| --- | --- | --- |
| Empty field | no request is sent | "Enter your username or email and password." |
| Wrong credentials (`4xx`) | `SIGN_IN_FAILED`, `.status` 400–499 | "Login failed. Check your username or email and password." |
| Platform outage (`5xx`) | `SIGN_IN_FAILED`, `.status` 500+ | "Zone01 is temporarily unavailable. Try again later." |
| Body is not JSON | `SyntaxError` | "Zone01 returned an unexpected response." |
| Body is not a JWT | `INVALID_TOKEN` | "Zone01 did not return a valid token format." |
| Network or CORS failure | `TypeError` from `fetch` | "Could not reach Zone01. Check your connection and try again." |
| GraphQL `401`/`403` | `SESSION_EXPIRED` | "Your session has expired. Please log in again." |
| Request aborted by logout | `AbortError` | ignored — no message |

All messages are written with `textContent`, never `innerHTML`, so server-provided text cannot inject markup.

---

## 10. Security notes

- **HTTPS is mandatory.** The Basic header contains only Base64, so over plain HTTP the password would be effectively public.
- **Do not persist the token.** It stays in `state.jwt`; a refresh logs the user out.
- **Never log the token or put it in a URL.** URLs end up in history, logs, and `Referer` headers.
- **The JWT payload is readable.** Do not expect privacy from it and never put secrets inside.
- **XSS is the main risk.** Any injected script could read `state.jwt` or wrap `fetch`. Rendering server data with `textContent` keeps that surface small.
- **Never hardcode credentials** in the source or commit them to git.

---

## 11. Mapping to the assignment requirements

| Requirement | Where in the code |
| --- | --- |
| Username-or-email and password fields | `index.html` (`#identifier`, `#password`) |
| Both fields must be filled | `handleLogin` empty check |
| `POST` to `/api/auth/signin` with Basic auth | `signIn` + `SIGNIN_URL` |
| Read the JWT and store it in the app state | `signIn` returns it, `state.jwt = token` |
| Start loading the profile after login | `showProfile()` + `loadProfile()` |
| Message for invalid credentials | `SIGN_IN_FAILED` branch in `handleLogin` |
| Separate message for network errors | final `else` in `handleLogin` |
| Clear the password after a successful login | `dom.loginForm.reset()` |
| Logout clears the session and shows the form | `handleLogout` + `showLogin` |
| Cancel an in-flight profile request on logout | `AbortController` in `state.profileRequest` |
| Back to login on an invalid/expired token | `SESSION_EXPIRED` handling in `loadProfile` |

---

## 12. Quick summary

1. The password is used **once**, to obtain a token; it is never stored and never sent to GraphQL.
2. A JWT is three Base64URL parts — header, readable payload, signature — with an `exp` claim.
3. `signIn` builds `identifier:password`, encodes it in UTF-8 then Base64, sends it as `Authorization: Basic`, reads the response as text, unwraps an optional JSON string, and validates the three-part shape.
4. The token is kept in memory in `state.jwt` and sent to GraphQL as `Authorization: Bearer`.
5. Logout and expiry both end in `showLogin`, which clears the token, the metrics, and the charts.

Next: the [GraphQL walkthrough](../03-graphql/explanation.md) explains how the token is used to fetch the profile data.



