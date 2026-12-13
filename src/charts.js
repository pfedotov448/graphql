import { dom } from './dom.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_PROJECT_BARS = 8;

/**
 * Create an SVG element and apply the given attributes.
 * @param {string} name - SVG tag name (e.g. 'line', 'text', 'rect').
 * @param {Record<string, string|number>} [attributes] - Attributes to set.
 * @returns {SVGElement} The created SVG element.
 */
function svgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

/**
 * Create an SVG <text> element with the given content.
 * @param {Record<string, string|number>} attributes - Text attributes.
 * @param {string|number} text - Content to display.
 * @returns {SVGElement} The created <text> element.
 */
function svgText(attributes, text) {
  const element = svgElement('text', attributes);
  element.textContent = text;
  return element;
}

/**
 * Shorten a label to `maxLength` characters, appending an ellipsis if cut.
 * @param {string} text - Original label.
 * @param {number} maxLength - Maximum allowed length.
 * @returns {string} The (possibly truncated) label.
 */
function truncateLabel(text, maxLength) {
  const value = String(text);
  return value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;
}

/**
 * Group XP transactions by day and compute a running cumulative total.
 * @param {Array<{ createdAt?: string, amount?: number|string }>} transactions
 * @returns {Array<{ day: string, cumulative: number }>} Sorted daily points.
 */
export function groupXpByDay(transactions) {
  const perDay = new Map();
  for (const transaction of transactions) {
    if (!transaction.createdAt) continue;
    const day = transaction.createdAt.slice(0, 10);
    const amount = Number(transaction.amount ?? 0);
    perDay.set(day, (perDay.get(day) ?? 0) + amount);
  }

  let running = 0;
  return [...perDay.keys()]
    .sort()
    .map((day) => {
      running += perDay.get(day);
      return { day, cumulative: running };
    });
}

/**
 * Group XP transactions by project (objectId) and resolve display names.
 * @param {Array<{ objectId?: number|string|null, amount?: number|string }>} transactions
 * @param {Map<number, string>} projectNames - id → name lookup.
 * @returns {Array<{ name: string, value: number }>} Per-project totals.
 */
export function groupXpByProject(transactions, projectNames) {
  const perProject = new Map();
  for (const transaction of transactions) {
    if (transaction.objectId == null) continue;
    const id = Number(transaction.objectId);
    const amount = Number(transaction.amount ?? 0);
    perProject.set(id, (perProject.get(id) ?? 0) + amount);
  }

  return [...perProject.entries()].map(([id, value]) => ({
    name: projectNames.get(id) ?? `Project #${id}`,
    value,
  }));
}

/**
 * Replace a container's content with a short empty-state message.
 * @param {HTMLElement} container - Target chart container.
 * @param {string} message - Message to display.
 * @returns {void}
 */
function showChartMessage(container, message) {
  const paragraph = document.createElement('p');
  paragraph.className = 'chart-message';
  paragraph.textContent = message;
  container.replaceChildren(paragraph);
}

/**
 * Build a cumulative XP line chart (a polyline, or a single point).
 * @param {Array<{ day: string, cumulative: number }>} points - Sorted points.
 * @returns {SVGElement} The chart <svg> element.
 */
function createLineChart(points) {
  const width = 360;
  const height = 200;
  const margin = { top: 26, right: 16, bottom: 34, left: 60 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-labelledby': 'xp-over-time-title',
  });
  svg.appendChild(
    svgText(
      { id: 'xp-over-time-title', x: margin.left, y: 16, 'font-size': 12, 'font-weight': 600 },
      'Cumulative XP over time',
    ),
  );

  const maxY = Math.max(...points.map((point) => point.cumulative), 0) || 1;

  const xAt = (index) =>
    points.length === 1
      ? margin.left + innerWidth / 2
      : margin.left + (innerWidth * index) / (points.length - 1);
  const yAt = (value) => margin.top + innerHeight - (innerHeight * value) / maxY;

  // Axes.
  svg.appendChild(
    svgElement('line', {
      x1: margin.left,
      y1: margin.top,
      x2: margin.left,
      y2: margin.top + innerHeight,
      stroke: '#333',
      'stroke-width': 1,
    }),
  );
  svg.appendChild(
    svgElement('line', {
      x1: margin.left,
      y1: margin.top + innerHeight,
      x2: margin.left + innerWidth,
      y2: margin.top + innerHeight,
      stroke: '#333',
      'stroke-width': 1,
    }),
  );

  // Y axis labels and unit.
  svg.appendChild(
    svgText(
      {
        x: margin.left - 6,
        y: margin.top + innerHeight,
        'text-anchor': 'end',
        'font-size': 10,
        'dominant-baseline': 'middle',
      },
      '0',
    ),
  );
  svg.appendChild(
    svgText(
      {
        x: margin.left - 6,
        y: margin.top,
        'text-anchor': 'end',
        'font-size': 10,
        'dominant-baseline': 'middle',
      },
      Math.round(maxY).toLocaleString(),
    ),
  );
  svg.appendChild(
    svgText(
      {
        x: 14,
        y: margin.top + innerHeight / 2,
        'font-size': 10,
        'text-anchor': 'middle',
        transform: `rotate(-90 14 ${margin.top + innerHeight / 2})`,
      },
      'XP',
    ),
  );

  // Data: a point when there is a single date, otherwise a polyline.
  if (points.length === 1) {
    svg.appendChild(
      svgElement('circle', {
        cx: xAt(0),
        cy: yAt(points[0].cumulative),
        r: 4,
        fill: '#2563eb',
      }),
    );
  } else {
    const polyline = points
      .map((point, index) => `${xAt(index)},${yAt(point.cumulative)}`)
      .join(' ');
    svg.appendChild(
      svgElement('polyline', {
        points: polyline,
        fill: 'none',
        stroke: '#2563eb',
        'stroke-width': 2,
      }),
    );
  }

  // X axis labels: first and last day.
  svg.appendChild(
    svgText({ x: margin.left, y: height - 10, 'font-size': 9, 'text-anchor': 'start' }, points[0].day),
  );
  if (points.length > 1) {
    svg.appendChild(
      svgText(
        { x: margin.left + innerWidth, y: height - 10, 'font-size': 9, 'text-anchor': 'end' },
        points[points.length - 1].day,
      ),
    );
  }

  return svg;
}

/**
 * Build a horizontal bar chart of XP per project.
 * @param {Array<{ name: string, value: number }>} items - Projects (pre-sorted by XP desc).
 * @param {string} title - Chart title.
 * @returns {SVGElement} The chart <svg> element.
 */
function createBarChart(items, title) {
  const width = 360;
  const rowHeight = 26;
  const margin = { top: 26, right: 44, bottom: 12, left: 116 };
  const innerWidth = width - margin.left - margin.right;
  const height = margin.top + margin.bottom + items.length * rowHeight;

  const svg = svgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-labelledby': 'xp-by-project-title',
  });
  svg.appendChild(
    svgText({ id: 'xp-by-project-title', x: 8, y: 16, 'font-size': 12, 'font-weight': 600 }, title),
  );

  const maxValue = Math.max(...items.map((item) => item.value), 0) || 1;
  const barHeight = rowHeight - 10;

  items.forEach((item, index) => {
    const y = margin.top + index * rowHeight;
    const barWidth = innerWidth * (item.value / maxValue);

    // Project name.
    svg.appendChild(
      svgText(
        {
          x: margin.left - 6,
          y: y + barHeight / 2,
          'text-anchor': 'end',
          'font-size': 10,
          'dominant-baseline': 'middle',
        },
        truncateLabel(item.name, 16),
      ),
    );

    // Bar sized by XP.
    svg.appendChild(
      svgElement('rect', {
        x: margin.left,
        y,
        width: barWidth,
        height: barHeight,
        fill: '#2563eb',
      }),
    );

    // XP value next to the bar.
    svg.appendChild(
      svgText(
        {
          x: margin.left + barWidth + 4,
          y: y + barHeight / 2,
          'font-size': 9,
          'dominant-baseline': 'middle',
        },
        item.value.toLocaleString(),
      ),
    );
  });

  return svg;
}

/**
 * Render both charts into their containers, or a message when there is no data.
 * @param {Array<object>} transactions - XP transactions from GraphQL.
 * @param {Map<number, string>} projectNames - id → name lookup.
 * @returns {void}
 */
export function renderStatistics(transactions, projectNames) {
  const points = groupXpByDay(transactions);
  if (points.length === 0) {
    showChartMessage(dom.xpOverTimeContainer, 'No XP data to display yet.');
  } else {
    dom.xpOverTimeContainer.replaceChildren(createLineChart(points));
  }

  const projects = groupXpByProject(transactions, projectNames).sort(
    (a, b) => b.value - a.value,
  );
  if (projects.length === 0) {
    showChartMessage(dom.xpByProjectContainer, 'No project XP to display yet.');
    return;
  }

  const shown = projects.slice(0, MAX_PROJECT_BARS);
  const isSubset = projects.length > shown.length;
  const title = isSubset ? `Top ${shown.length} projects by XP` : 'XP by project';
  dom.xpByProjectContainer.replaceChildren(createBarChart(shown, title));
}

/**
 * Empty both chart containers (used on logout/session expiry).
 * @returns {void}
 */
export function clearCharts() {
  dom.xpOverTimeContainer.replaceChildren();
  dom.xpByProjectContainer.replaceChildren();
}

