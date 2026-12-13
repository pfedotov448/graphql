import { dom } from './dom.js';
import { clearCharts } from './charts.js';
import { state } from './state.js';

/**
 * Reset the session UI back to the logged-out state.
 * @param {string} [message] - Optional status message for the login form.
 * @returns {void}
 */
export function showLogin(message = '') {
  state.jwt = null;
  dom.profileStatus.textContent = '';
  dom.profileLogin.textContent = '—';
  dom.profileXp.textContent = '—';
  dom.profileAudits.textContent = '—';
  clearCharts();
  dom.profileSection.hidden = true;
  dom.loginSection.hidden = false;
  dom.loginStatus.textContent = message;
  dom.identifierInput.focus();
}

/**
 * Switch the UI to the profile view after a successful login.
 * @returns {void}
 */
export function showProfile() {
  dom.loginSection.hidden = true;
  dom.profileSection.hidden = false;
  dom.logoutButton.focus();
}
