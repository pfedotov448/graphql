# Stage 5. SVG charts — implementation notes

This file describes what was done in stage 5: the profile statistics section
with **two different SVG charts** built from the user's real GraphQL data.

The chart logic and rendering live in `src/charts.js`, data loading in
`src/profile.js`, and responsiveness in `styles.css`. The markup for the charts
was already present in `index.html`:

```html
<h2>Statistics</h2>
<div id="xp-over-time"></div>
<div id="xp-by-project"></div>
```

---

## 1. Where the data comes from

The charts use **the same set of XP transactions** as the total XP in the
profile. The `transaction` query (stage 3) already returns the required fields:

- `amount` — how much XP was awarded;
- `createdAt` — the date (needed for the "XP over time" chart);
- `objectId` — which project/object it belongs to (for the "XP by project" chart).

**Project names** are fetched with a separate query by `objectId`. In
`loadProfile` the unique `objectId` values are collected and the following query
is executed:

```graphql
query ProjectNames {
  object(where: { id: { _in: [ ...list of ids... ] } }) {
    id
    name
  }
}
```

The result is turned into an `id → name` `Map`. If the names query fails (except
for `SESSION_EXPIRED`/abort cases), the charts are still rendered with the
fallback label `Project #<id>`.

---

## 2. Cumulative line chart (XP over time)

Functions: `groupXpByDay` + `createLineChart`.

1. `groupXpByDay` groups transactions by date (`createdAt.slice(0, 10)`), sums
   XP per day, sorts dates ascending and computes a **running total** for each
   date: `[{ day, cumulative }]`.
2. `createLineChart` draws:
   - axes (`<line>`), Y-axis labels (`0` and the maximum) and the unit `XP`;
   - the line as `<polyline>` (for several dates) or a `<circle>` point when
     there is only one date;
   - the first and last date labels on the X axis;
   - a `viewBox` and a `<title>` (accessibility via `aria-labelledby`).

The last point of the chart equals the profile's total XP — the result matches
because the same set of transactions is used.

---

## 3. Bar chart (XP by project)

Functions: `groupXpByProject` + `createBarChart`.

1. `groupXpByProject` groups transactions by `objectId`, sums `amount` within
   each group and substitutes the project name from the `Map` (or `Project #id`).
2. `createBarChart` draws **horizontal bars** as `<rect>`:
   - project name on the left (long names are truncated, `truncateLabel`);
   - the bar length is proportional to XP;
   - the numeric XP value on the right;
   - the chart is sorted by XP descending.
3. The **top 8 projects** are shown (`MAX_PROJECT_BARS = 8`). If there are more
   projects, the title reads `Top N projects by XP` — honestly indicating that
   only a subset is shown.

---

## 4. Robustness and edge cases

- **Empty data.** If there are no transactions, a message is shown instead of a
  chart (`showChartMessage`, class `.chart-message`).
- **Zeros and equal values.** The scale is computed with `Math.max(...) || 1`,
  so there is no division by zero: the chart works correctly with zero or equal
  values.
- **A single date.** The line chart draws a point instead of an empty line.
- **No project names.** The fallback label `Project #id` is used.
- **Logout.** The `logout` handler clears both chart containers
  (`replaceChildren()`) so the previous user's data does not remain on screen.

---

## 5. Rendering and styling

- All SVG is built with `document.createElementNS` (SVG namespace), without
  `innerHTML` — data is inserted as text (`textContent`), which is safe.
- Each chart has its own `viewBox`, a `<title>`, and axis/unit labels.
- In `styles.css` the SVGs are responsive:

```css
#xp-over-time svg,
#xp-by-project svg {
  display: block;
  width: 100%;
  height: auto;
}
```

This keeps the labels readable on narrow screens.

---

## 6. Stage completion criteria

**Stage 5 is complete** when the profile statistics section shows **two
different SVG charts** built from the current user's data:

1. cumulative XP over time (line/point);
2. XP by project (bars).

Both conditions are met. The next step is
[stage 6: deployment and verification](../06-deployment/README.md).

