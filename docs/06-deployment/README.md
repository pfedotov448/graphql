# 6. Deployment and Verification

1. Choose a hosting provider. Set the publish directory to the folder containing `index.html` and the app assets. If your project has a build step, use the build output directory.
2. Check the relative paths to CSS and JavaScript, especially if the site's URL includes the repository name. Make sure the published files contain no passwords or JWTs.
3. Publish the site, open its HTTPS address in a private browser window, and go through the checklist below. If requests worked locally but fail on the published site, check the browser's Network tab for the response status or a CORS error.
4. Save the published URL for your project submission.

## Submission Checklist

- [ ] Login works with both a username and an email.
- [ ] Invalid credentials trigger a clear error message.
- [ ] Logging out clears the session state and restores the login form.
- [ ] The app uses a basic GraphQL query, a nested query, and a query with arguments.
- [ ] The profile displays three metrics for the current user.
- [ ] The statistics section displays at least two different SVG charts.
- [ ] The published site opens over HTTPS and its assets load.

[Project plan](../README.md) · [Original assignment](../instruction.md)
