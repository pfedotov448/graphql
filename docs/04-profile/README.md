# 4. Profile

1. After login, show a loading state while the GraphQL requests are running.
2. Display three metrics. For the example in this plan, read the username from `user`, sum `amount` across the selected XP transactions, and display the audit ratio from `user`. If you choose a different metric, add the necessary fields to the query.
3. Label the XP units. Display “No data” if the audit ratio is unavailable. If loading fails, show an error message and a retry button.
4. Add an accessible logout button and a “Statistics” section. Check that the form and profile are readable on narrow screens and usable with a keyboard.

**This stage is complete** when the profile displays three labeled metrics after login and clearly communicates loading, errors, and missing data.

Next, build the [SVG charts](../05-svg-charts/README.md).
