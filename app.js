const signinUrl = 'https://platform.zone01.gr/api/auth/signin';
const graphqlUrl = 'https://platform.zone01.gr/api/graphql-engine/v1/graphql';

const loginForm = document.querySelector('#login-form'); // # Means selecting an element by its ID. In this case, it selects the element with the ID "login-form".
const loginSection = document.querySelector('#login');
const loginStatus = document.querySelector('#login-status');
const identifierInput = document.querySelector('#identifier');
const passwordInput = document.querySelector('#password');
const loginButton = loginForm.querySelector('button[type="submit"]');
const profileSection = document.querySelector('#profile');
const logoutButton = document.querySelector('#logout');
const profileStatus = document.querySelector('#profile-status');
const profileLogin = document.querySelector('#profile-login');
const profileXp = document.querySelector('#profile-xp');
const profileAudits = document.querySelector('#profile-audits');

let jwt = null;
let profileRequest = null;

async function fetchGraphQL(query, signal) {
  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${jwt}`,
    },
    body: JSON.stringify({ query }),
    signal,
  });

  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('The GraphQL server returned an invalid response.');
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('SESSION_EXPIRED');
    }
    throw new Error(`GraphQL request failed (${response.status}).`);
  }

  if (body.errors?.length) {
    throw new Error(body.errors.map((error) => error.message).join(' '));
  }

  if (!body.data) {
    throw new Error('The GraphQL response contained no data.');
  }

  return body.data;
}

async function loadProfile() {
  if (!jwt) return;

  profileRequest = new AbortController();
  profileStatus.textContent = 'Loading profile…';
  profileLogin.textContent = '—';
  profileXp.textContent = '—';
  profileAudits.textContent = '—';

  const query = `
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
  `;

  try {
    const data = await fetchGraphQL(query, profileRequest.signal);
    const user = data.user?.[0];
    const transactions = data.transaction ?? [];
    const totalXp = transactions.reduce(
      (total, transaction) => total + Number(transaction.amount ?? 0),
      0,
    );

    profileLogin.textContent = user?.login ?? 'No data';
    profileXp.textContent = `${totalXp.toLocaleString()} XP`;
    profileAudits.textContent =
      typeof user?.auditRatio === 'number'
        ? user.auditRatio.toFixed(2)
        : 'No data';
    profileStatus.textContent = '';
  } catch (error) {
    if (error.name === 'AbortError') {
      return;
    }

    if (error.message === 'SESSION_EXPIRED') {
      jwt = null;
      profileSection.hidden = true;
      loginSection.hidden = false;
      loginStatus.textContent = 'Your session has expired. Please log in again.';
      identifierInput.focus();
      return;
    }

    profileStatus.textContent = `Could not load the profile: ${error.message}`;
  } finally {
    profileRequest = null;
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault(); // Prevents the default form submission behavior, which would cause a page reload. Instead, we handle the form submission with JavaScript.

  const identifier = identifierInput.value.trim();
  const password = passwordInput.value;

  if (!identifier || !password) {
    loginStatus.textContent = 'Enter your username or email and password.';
    return;
  }

  loginButton.disabled = true;
  loginStatus.textContent = 'Logging in…';

  try {
    const bytes = new TextEncoder().encode(`${identifier}:${password}`);
    const credentials = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));

    const response = await fetch(signinUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
      },
    });

    if (!response.ok) {
      loginStatus.textContent = response.status >= 500
        ? 'Zone01 is temporarily unavailable. Try again later.'
        : 'Login failed. Check your username or email and password.';
      return;
    }

    const body = (await response.text()).trim();
    const token = body.startsWith('"') ? JSON.parse(body) : body;

    if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
      loginStatus.textContent = 'Zone01 did not return a valid token format.';
      return;
    }

    jwt = token;
    loginForm.reset();
    loginStatus.textContent = '';
    loginSection.hidden = true;
    profileSection.hidden = false;
    logoutButton.focus();
    await loadProfile();
  } catch (error) {
    loginStatus.textContent = error instanceof SyntaxError
      ? 'Zone01 returned an unexpected response.'
      : 'Could not reach Zone01. Check your connection and try again.';
  } finally {
    loginButton.disabled = false;
  }
});

logoutButton.addEventListener('click', () => {
  profileRequest?.abort();
  profileRequest = null;
  jwt = null;
  profileStatus.textContent = '';
  profileLogin.textContent = '—';
  profileXp.textContent = '—';
  profileAudits.textContent = '—';
  profileSection.hidden = true;
  loginSection.hidden = false;
  identifierInput.focus();
});