import { dom } from './dom.js';
import { state } from './state.js';
import { fetchGraphQL } from './api.js';
import { renderStatistics } from './charts.js';
import { showLogin } from './ui.js';

/**
 * Load the authenticated user's profile, fill the metrics and render charts.
 * On an expired session it returns the user to the login screen.
 * @returns {Promise<void>}
 */
export async function loadProfile() {
  if (!state.jwt) return;

  state.profileRequest = new AbortController();
  const { signal } = state.profileRequest;

  dom.profileStatus.textContent = 'Loading profile…';
  dom.profileLogin.textContent = '—';
  dom.profileXp.textContent = '—';
  dom.profileAudits.textContent = '—';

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
    const data = await fetchGraphQL(query, signal);
    const user = data.user?.[0];
    const transactions = data.transaction ?? [];
    const totalXp = transactions.reduce(
      (total, transaction) => total + Number(transaction.amount ?? 0),
      0,
    );

    dom.profileLogin.textContent = user?.login ?? 'No data';
    dom.profileXp.textContent = `${totalXp.toLocaleString()} XP`;
    dom.profileAudits.textContent =
      typeof user?.auditRatio === 'number'
        ? user.auditRatio.toFixed(2)
        : 'No data';
    dom.profileStatus.textContent = '';

    const objectIds = [
      ...new Set(
        transactions
          .map((transaction) => transaction.objectId)
          .filter((id) => id != null),
      ),
    ];
    let projectNames = new Map();

    if (objectIds.length > 0) {
      try {
        const objectQuery = `
          query ProjectNames {
            object(where: { id: { _in: [${objectIds.join(', ')}] } }) {
              id
              name
            }
          }
        `;
        const objectData = await fetchGraphQL(objectQuery, signal);
        const objects = objectData.object ?? [];
        projectNames = new Map(
          objects.map((object) => [Number(object.id), object.name]),
        );
      } catch (nameError) {
        if (
          nameError.name === 'AbortError' ||
          nameError.message === 'SESSION_EXPIRED'
        ) {
          throw nameError;
        }
        // Project names are optional; charts fall back to "Project #id".
      }
    }

    renderStatistics(transactions, projectNames);
  } catch (error) {
    if (error.name === 'AbortError') {
      return;
    }

    if (error.message === 'SESSION_EXPIRED') {
      showLogin('Your session has expired. Please log in again.');
      return;
    }

    dom.profileStatus.textContent = `Could not load the profile: ${error.message}`;
  } finally {
    state.profileRequest = null;
  }
}
