# 2. Login and Logout

1. Add two fields to the form, “Username or email” and “Password.” Check that both are filled in when the user submits the form.
2. Build the string `identifier:password`, encode it in Base64, and send a `POST` request to `https://platform.zone01.gr/api/auth/signin` with the `Authorization: Basic <Base64 string>` header.
3. On success, read the JWT, store it in the app state, and start loading the profile. In-memory storage is enough if the user logs in again after refreshing the page.
4. If the credentials are invalid, show a message next to the form and let the user try again. Show a separate message for network errors. Clear the password field after a successful login.
5. On logout, clear the JWT and profile data, hide the profile, and show the login form. If a profile request is still running, cancel it or ignore its result after logout.

**This stage is complete** when login works with either a username or an email, invalid credentials trigger a clear error, and logout restores the login form.

For a detailed walkthrough of what a JWT is, why the app needs one, and what the login code does, see [explanation.md](explanation.md).

Next, write the [GraphQL queries](../03-graphql/README.md).
