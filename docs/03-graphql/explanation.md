# Code walkthrough: how GraphQL works in stage 3

This file explains exactly how the app talks to the Zone01 GraphQL server.
The code lives in the `src/` folder — in two modules: `fetchGraphQL`
in `src/api.js` (the transport layer) and `loadProfile` in `src/profile.js`
(the query itself and parsing of the response).

---

## 1. What GraphQL is and where we send requests

GraphQL is a query language for APIs. Unlike REST (where each resource has its
own URL), here **a single address** accepts a request in a `POST` body, and the
client describes in the query exactly which fields it needs.

Two addresses are defined in `src/config.js`:

```js
export const SIGNIN_URL =
  'https://platform.zone01.gr/api/auth/signin';
export const GRAPHQL_URL =
  'https://platform.zone01.gr/api/graphql-engine/v1/graphql';
```

- `SIGNIN_URL` — here we go to obtain the JWT token (stage 2, login).
- `GRAPHQL_URL` — all data requests go here. This is the one we care about here.

The main Zone01 rule: the data the server returns is **tied to the owner of the
token** — that is, to the user whose JWT we passed. So without a token the data
won't come back (an authorization error is returned instead).

---

## 2. The `fetchGraphQL` function — request transport

This is a wrapper around `fetch` that knows how to correctly send a GraphQL
query and handle the response. Let's go through it piece by piece.

```js
async function fetchGraphQL(query, signal) {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${state.jwt}`,
    },
    body: JSON.stringify({ query }),
    signal,
  });
```

What happens here:

- **`method: 'POST'`** — GraphQL is always sent with the POST method to the same URL.
- **`Content-Type: application/json`** — we tell the server the request body is JSON.
- **`Authorization: Bearer ${state.jwt}`** — we pass the JWT from `state.jwt` as a
  Bearer token. Without it the server won't know whose data to return (and will
  reply 401/403).
- **`body: JSON.stringify({ query })`** — the request body is a JSON object with a
  `query` field whose value is the GraphQL query string. The format looks like:
  `{ "query": "{ user { id } }" }`.
  (If variables were needed, we would add a `variables` field too — but this
  project doesn't use them; values are written directly into the query.)
- **`signal`** — an `AbortSignal` from an `AbortController`. It lets us **cancel**
  the request, for example when logging out (see the logout handler in
  `src/auth.js`). This is not part of GraphQL but protection against "hanging"
  responses.

### Parsing the response and handling errors

```js
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('The GraphQL server returned an invalid response.');
  }
```

First we try to parse the response as JSON. If the server returned something that
is not JSON (for example, an HTML error page), we catch the exception and throw a
clear error.

```js
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('SESSION_EXPIRED');
    }
    throw new Error(`GraphQL request failed (${response.status}).`);
  }
```

`response.ok` is `false` for an HTTP code outside the 200–299 range. We handle
**401/403** separately — this means "the token is invalid or expired". We throw a
special `'SESSION_EXPIRED'` string so the caller knows it must send the user back
to the login form. Other codes (5xx and so on) → a generic error.

```js
  if (body.errors?.length) {
    throw new Error(body.errors.map((error) => error.message).join(' '));
  }
```

**An important GraphQL feature:** errors come at two levels.

1. HTTP errors (server/network) — handled above via `response.ok`.
2. Errors **inside a successful response** — HTTP code 200, but the body contains
   an `errors` array (for example, a syntax error in the query). That is exactly
   what we check here: we collect all `message` values into a single string and
   throw an exception.

```js
  if (!body.data) {
    throw new Error('The GraphQL response contained no data.');
  }

  return body.data;
}
```

A successful GraphQL response always looks like `{ "data": {...} }` (plus,
possibly, `errors`). We return **only `body.data`** — the clean data, without the
wrapper. Downstream, in `loadProfile`, we work with this structure.

---

## 3. The query in `loadProfile` — the three required query forms

The assignment requires using **all three forms** of GraphQL queries: basic,
with arguments, and nested. In `loadProfile` they are combined into **one**
query — this is allowed. The query string (in `src/profile.js`):

```graphql
query ProfileData {
  user {
    id
    login
    auditRatio
  }

  transaction(
    where: { type: { _eq: "xp" } }
    order_by: { createdAt: asc }
  ) {
    amount
    createdAt
    objectId
  }

  result {
    id
    user {
      id
      login
    }
  }
}
```

Let's look at each part:

### 3.1 Basic query — `user`

```graphql
user {
  id
  login
  auditRatio
}
```

- The `user` field is the users table; it returns an **array** (which is why below
  we write `data.user?.[0]` — take the first one).
- `id`, `login` — the ID and login of the current user.
- `auditRatio` — the audit ratio (this field exists in the `user` schema), one of
  the three profile metrics.
- There are **no arguments** here — this is the "basic query". The server returns
  only the data of the token owner automatically.

### 3.2 Query with arguments — `transaction`

```graphql
transaction(
  where: { type: { _eq: "xp" } }
  order_by: { createdAt: asc }
) {
  amount
  createdAt
  objectId
}
```

- `where: { type: { _eq: "xp" } }` — a filter: only transactions whose `type`
  equals `"xp"` (that is, awarded experience). `_eq` means "equals".
- `order_by: { createdAt: asc }` — sort by creation date, ascending. These are
  the query **arguments** — the second required form.
- Returned fields:
  - `amount` — how much XP was awarded;
  - `createdAt` — when (needed for the "XP over time" chart in stage 5);
  - `objectId` — which object/project it relates to (for the "XP by project"
    chart in stage 5).

### 3.3 Nested query — `result { ... user { ... } }`

```graphql
result {
  id
  user {
    id
    login
  }
}
```

- Here, for each `result` we request the related `user` object and, inside it, the
  `id` and `login` fields. This is **nesting** (fields inside a field) — the third
  required form. It is taken straight from the assignment example
  (`result { id user { id login } }`).

---

## 4. How the query result is used

After `const data = await fetchGraphQL(query, ...)`, `data` holds an object with
three keys: `user`, `transaction`, `result`. Then:

```js
const user = data.user?.[0];
```

We take the first user from the array (the query always returns an array).

```js
const transactions = data.transaction ?? [];
const totalXp = transactions.reduce(
  (total, transaction) => total + Number(transaction.amount ?? 0),
  0,
);
```

- `data.transaction ?? []` — if the field came back empty/`null`, we substitute an
  empty array so `.reduce` doesn't fail.
- `reduce` sums all `amount` values → giving the **total XP**. `Number(...)` handles
  the case where the value arrived as a string; `?? 0` guards against `null`.

```js
dom.profileLogin.textContent = user?.login ?? 'No data';
dom.profileXp.textContent = `${totalXp.toLocaleString()} XP`;
dom.profileAudits.textContent =
  typeof user?.auditRatio === 'number'
    ? user.auditRatio.toFixed(2)
    : 'No data';
```

- Login, total XP, and `auditRatio` (rounded to 2 decimals) are rendered into the
  markup — these are the three profile metrics (stage 4).


---

## 5. Mapping to the assignment requirements

| Assignment requirement | Where in the code |
| --- | --- |
| POST to `.../graphql` | `fetchGraphQL`, `method: 'POST'` |
| `Content-Type: application/json` | header in `fetchGraphQL` |
| `Authorization: Bearer <JWT>` | header in `fetchGraphQL` |
| Body `{ query }` (JSON) | `body: JSON.stringify({ query })` |
| Basic query | `user { id login auditRatio }` |
| Query with arguments | `transaction(where: { type: { _eq: "xp" } } order_by: { createdAt: asc })` |
| Nested query | `result { id user { id login } }` |
| HTTP error handling | `response.ok` check, 401/403 → `SESSION_EXPIRED` |
| Handling `errors` in the response | `if (body.errors?.length)` |
| Back to login on an invalid JWT | `catch` in `loadProfile` on `SESSION_EXPIRED` |
| Pagination | the query has no `limit`/`offset` → the server returns the default page; when needed, add `limit` and `offset` and load pages progressively |

---

## 6. Quick summary

1. `fetchGraphQL` — low-level sending: POST + JSON body `{ query }` +
   Bearer token, then careful handling of HTTP errors and the `errors` field.
2. `loadProfile` — fetches all three forms in **one** query (basic `user`,
   `transaction` with arguments, `result` with nested `user`) and turns the
   response into three profile metrics (login, total XP, audit ratio).
3. The returned `body.data` is "clean" data; everything else (network, statuses,
   `errors`) has already been handled inside `fetchGraphQL`.

