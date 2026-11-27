# 3. GraphQL Queries

1. Log in to the platform and open GraphiQL. Check the schema for the audit ratio field name, the filters supported by `transaction`, and the available relationships for projects.
2. Create a function that sends a `POST` request to `https://platform.zone01.gr/api/graphql-engine/v1/graphql`. Send a JSON body with `query` and, when needed, `variables`. Set the `Content-Type: application/json` and `Authorization: Bearer <JWT>` headers.
3. Use a **basic query** on `user` to fetch `id`, `login`, and the audit ratio field if available.
4. Use a **query with arguments** on `transaction`. Filter for records with `type: xp` and fetch at least `amount`, `createdAt`, and `objectId`. If the profile shows XP for a specific program, apply the same program filter to the total and both charts.
5. Use a **nested query** to fetch project names with the transactions if the schema provides that relationship. If the relationship is unavailable, fetch names with a separate `object` query and match records by `objectId`. For the required nested query, use a relationship you verified in GraphiQL, such as `result { id user { id login } }` from the assignment.
6. Handle HTTP errors and the `errors` array in the GraphQL JSON response. If the JWT is invalid, return the user to the login form. If the query results are paginated, fetch the pages you need before calculating totals.

**This stage is complete** when the app fetches the current user's data and uses all three query forms. Check the syntax against the [assignment examples](../instruction.md#required-graphql-query-types).

Next, build the [profile](../04-profile/README.md).
