import { dom } from './dom.js';
import { state } from './state.js';
import { signIn } from './api.js';
import { loadProfile } from './profile.js';
import { showLogin, showProfile } from './ui.js';

/**
 * Handle the login form submit: authenticate, switch to the profile, load data.
 * @param {SubmitEvent} event - The form submit event.
 * @returns {Promise<void>}
 */
async function handleLogin(event) {
  event.preventDefault(); // Handle the submit ourselves instead of reloading the page.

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
    if (error.message === 'SIGN_IN_FAILED') {
      dom.loginStatus.textContent =
        error.status >= 500
          ? 'Zone01 is temporarily unavailable. Try again later.'
          : 'Login failed. Check your username or email and password.';
    } else if (error.message === 'INVALID_TOKEN') {
      dom.loginStatus.textContent = 'Zone01 did not return a valid token format.';
    } else if (error instanceof SyntaxError) {
      dom.loginStatus.textContent = 'Zone01 returned an unexpected response.';
    } else {
      dom.loginStatus.textContent =
        'Could not reach Zone01. Check your connection and try again.';
    }
  } finally {
    dom.loginButton.disabled = false;
  }
}

/**
 * Handle logout: abort any in-flight request and return to the login screen.
 * @returns {void}
 */
function handleLogout() {
  state.profileRequest?.abort();
  state.profileRequest = null;
  showLogin('');
}

/**
 * Attach the login and logout event listeners once at startup.
 * @returns {void}
 */
export function initAuth() {
  dom.loginForm.addEventListener('submit', handleLogin);
  dom.logoutButton.addEventListener('click', handleLogout);
}
