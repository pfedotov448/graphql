# 5. SVG Charts

The assignment requires **at least two different SVG charts**. This plan uses two charts based on XP data.

1. Use the same set of XP transactions as the total in the profile. Prepare the `createdAt`, `amount`, and `objectId` fields and the project names.
2. Build a **cumulative XP line chart**. Group transactions by date, sum the XP for each day, and sort the dates in ascending order. Calculate the running total for each date. Draw the line with `<path>` or `<polyline>`. Show a point if there is only one date.
3. Build an **XP by project bar chart**. Group project transactions by `objectId` and sum `amount` within each group. Draw the bars with `<rect>` and label the projects and their XP values. If the chart shows only a subset of projects, indicate this in the title.
4. Set a `viewBox` for each `<svg>`, add a title, and label the axes or indicate the XP units. If there is no data, show a message in place of the chart. Check that the scale works when values are identical or zero.
5. Compare the last point on the line chart with the total XP in the profile. Check a few bars against the source records and make sure the labels are readable on narrow screens.

**This stage is complete** when the profile displays two different SVG charts using the user's data.

Next, [deploy and verify the site](../06-deployment/README.md).
