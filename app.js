const signinUrl = 'https://platform.zone01.gr/api/auth/signin';

const loginForm = document.querySelector('#login-form');
const loginSection = document.querySelector('#login');
const loginStatus = document.querySelector('#login-status');
const identifierInput = document.querySelector('#identifier');
const passwordInput = document.querySelector('#password');
const loginButton = loginForm.querySelector('button[type="submit"]');
const profileSection = document.querySelector('#profile');
const logoutButton = document.querySelector('#logout');

let jwt = null;

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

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
  } catch (error) {
    loginStatus.textContent = error instanceof SyntaxError
      ? 'Zone01 returned an unexpected response.'
      : 'Could not reach Zone01. Check your connection and try again.';
  } finally {
    loginButton.disabled = false;
  }
});

logoutButton.addEventListener('click', () => {
  jwt = null;
  profileSection.hidden = true;
  loginSection.hidden = false;
  identifierInput.focus();
});