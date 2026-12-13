// Shared, mutable session state used across modules.
// `jwt` holds the current token; `profileRequest` tracks the in-flight
// AbortController so the request can be cancelled on logout.
export const state = {
  jwt: null,
  profileRequest: null,
};
