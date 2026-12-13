// Cached DOM references. ES modules are deferred, so the document markup is
// already parsed by the time this file runs.
export const dom = {
  loginForm: document.querySelector('#login-form'),
  loginSection: document.querySelector('#login'),
  loginStatus: document.querySelector('#login-status'),
  identifierInput: document.querySelector('#identifier'),
  passwordInput: document.querySelector('#password'),
  loginButton: document.querySelector('#login-form button[type="submit"]'),
  profileSection: document.querySelector('#profile'),
  logoutButton: document.querySelector('#logout'),
  profileStatus: document.querySelector('#profile-status'),
  profileLogin: document.querySelector('#profile-login'),
  profileXp: document.querySelector('#profile-xp'),
  profileAudits: document.querySelector('#profile-audits'),
  xpOverTimeContainer: document.querySelector('#xp-over-time'),
  xpByProjectContainer: document.querySelector('#xp-by-project'),
};
