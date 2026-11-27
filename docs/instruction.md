# GraphQL Profile Project

## Objective

Learn the GraphQL query language by building and hosting a profile page that displays your own school data. Create a login page to access the platform's [GraphQL endpoint](https://platform.zone01.gr/api/graphql-engine/v1/graphql).

## Profile page

Choose three pieces of information to display on your profile. Examples include:

- Basic user identification
- XP earned
- Grades
- Audits
- Skills

Add a statistics section with **at least two different SVG charts** based on your school data. Choose the layout and chart types, keeping the interface easy to use. You can make the charts interactive or animated.

Possible charts include:

- XP earned over time
- XP earned by project
- Audit ratio
- Project pass/fail ratio
- JS or Go Piscine statistics, such as the pass/fail ratio or attempts per exercise

You may display other relevant information as well.

## Login and authentication

1. Send a `POST` request to the [sign-in endpoint](https://platform.zone01.gr/api/auth/signin) to obtain a JWT. Use Basic authentication with the Base64-encoded credentials in the `Authorization` header.
2. Support both `username:password` and `email:password`.
3. Show an appropriate error message if the credentials are invalid.
4. Send the JWT as a Bearer token in the `Authorization` header when querying GraphQL. The API limits access to data belonging to the authenticated user. You may inspect the JWT to find the user's ID.
5. Provide a way to log out.

## GraphQL data

The API exposes tables such as `user`, `transaction`, `progress`, `result`, and `object`. Consult the platform's database structure and relationship documentation for more details. While logged in to the platform, you can explore the schema in GraphiQL. Schema introspection shows the available query arguments.

### `user`

Contains user information. You can also access the audit ratio through this table.

| id | login |
| --- | --- |
| 1 | person1 |

### `transaction`

Contains XP transactions and other transaction data.

| id | type | amount | objectId | userId | createdAt | path |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | xp | 234 | 42 | 1 | 2021-07-26T13:04:02.301092+00:00 | /madere/div-01/graphql |
| 2 | xp | 1700 | 2 | 1 | 2021-07-26T13:04:02.301092+00:00 | /madere/div-01/graphql |
| 3 | xp | 175 | 64 | 1 | 2021-07-26T13:04:02.301092+00:00 | /madere/div-01/graphql |

### `progress`

Tracks the student's progression.

| id | userId | objectId | grade | createdAt | updatedAt | path |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 3001 | 1 | 2021-07-26T13:04:02.301092+00:00 | 2021-07-26T13:04:02.301092+00:00 | /madere/piscine-go/quest-01 |
| 2 | 1 | 198 | 0 | 2021-07-26T13:04:02.301092+00:00 | 2021-07-26T13:04:02.301092+00:00 | /madere/piscine-go/quest-01 |
| 3 | 1 | 177 | 1 | 2021-07-26T13:04:02.301092+00:00 | 2021-07-26T13:04:02.301092+00:00 | /madere/piscine-go/quest-01 |

### `result`

Contains results that also show the student's progression.

| id | objectId | userId | grade | type | createdAt | updatedAt | path |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 3 | 1 | 0 | | 2021-07-26T13:04:02.301092+00:00 | 2021-07-26T13:04:02.301092+00:00 | /madere/div-01/graphql |
| 2 | 23 | 1 | 0 | | 2021-07-26T13:04:02.301092+00:00 | 2021-07-26T13:04:02.301092+00:00 | /madere/div-01/graphql |
| 3 | 41 | 1 | 1 | | 2021-07-26T13:04:02.301092+00:00 | 2021-07-26T13:04:02.301092+00:00 | /madere/div-01/graphql |

### `object`

Contains information about objects such as exercises and projects.

| id | name | type | attrs |
| --- | --- | --- | --- |
| 1 | 0 | exercise | `{}` |
| 2 | 0 | project | `{}` |
| 3 | 1 | exercise | `{}` |

## Required GraphQL query types

Use **all three forms** in your project. You can combine them in a query or use them separately.

### 1. Basic query

Request the ID of the authenticated user. The `user` field returns an array.

```graphql
{
  user {
    id
  }
}
```

Add `login` to request both fields.

```graphql
{
  user {
    id
    login
  }
}
```

### 2. Query with arguments

Use the `where` argument to filter the `object` table by ID.

```graphql
{
  object(where: { id: { _eq: 3323 } }) {
    name
    type
  }
}
```

### 3. Nested query

Request each result's ID together with the ID and login of its associated user.

```graphql
{
  result {
    id
    user {
      id
      login
    }
  }
}
```

## Hosting

Publish the profile online. You may choose any hosting provider, such as GitHub Pages or Netlify.

## Topics covered

- GraphQL and GraphiQL
- JWT, authentication, and authorization
- Web hosting
- Human–computer interaction and UI/UX basics
