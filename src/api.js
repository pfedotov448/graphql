import { GRAPHQL_URL, SIGNIN_URL } from './config.js';
import { state } from './state.js';

/**
 * Send a GraphQL query and return its `data`, throwing on any failure.
 * @param {string} query - The GraphQL query string.
 * @param {AbortSignal} [signal] - Optional signal to abort the request.
 * @returns {Promise<object>} The `data` object from the response.
 * @throws {Error} On network, HTTP, GraphQL, or empty-data errors.
 */
export async function fetchGraphQL(query, signal) {
  const response = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${state.jwt}`,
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

/**
 * Authenticate with Basic auth and return the raw JWT token string.
 * @param {string} identifier - Username or email.
 * @param {string} password - User password.
 * @returns {Promise<string>} The JWT token.
 * @throws {Error} `SIGN_IN_FAILED` (with `.status`) or `INVALID_TOKEN`.
 */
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
