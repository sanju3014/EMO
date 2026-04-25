'use strict';

/**
 * ChartTemplates — Pre-built creative chart specs that can be triggered by name.
 *
 * Each template returns a function that optionally accepts custom data so the
 * user can supply their own numbers while keeping the template's aesthetic.
 *
 * Usage:
 *   const spec = ChartTemplates.get('sales-trend')({ data: [10, 20, 15, 40] });
 *   const buffer = await ChartEngine.renderToBuffer(spec);
 */

const MONTHS  = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS    = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

// ─── Template registry ────────────────────────────────────────────────────────

const templates = {

  // ── 1. Monthly Sales Trend ─────────────────────────────────────────────────
  'sales-trend': (opts = {}) => ({
    type:    'area',
    title:   opts.title    || '📈 Monthly Sales Trend',
    palette: opts.palette  || 'ocean',
    labels:  opts.labels   || MONTHS,
    datasets: [{
      label: opts.seriesLabel || 'Revenue ($)',
      data:  opts.data || [4200, 5800, 5100, 7300, 8100, 7600, 9200, 8700, 10500, 11200, 10800, 13400],
    }],
  }),

  // ── 2. Weekly Activity ────────────────────────────────────────────────────
  'weekly-activity': (opts = {}) => ({
    type:    'bar',
    title:   opts.title    || '📊 Weekly Activity',
    palette: opts.palette  || 'neon',
    labels:  opts.labels   || DAYS,
    datasets: [{
      label: opts.seriesLabel || 'Sessions',
      data:  opts.data || [120, 98, 145, 170, 200, 230, 85],
    }],
  }),

  // ── 3. Market Share ───────────────────────────────────────────────────────
  'market-share': (opts = {}) => ({
    type:    'doughnut',
    title:   opts.title    || '🥧 Market Share',
    palette: opts.palette  || 'sunset',
    labels:  opts.labels   || ['Product A', 'Product B', 'Product C', 'Other'],
    datasets: [{
      label: 'Share',
      data:  opts.data || [42, 28, 18, 12],
    }],
  }),

  // ── 4. Budget Breakdown ───────────────────────────────────────────────────
  'budget-breakdown': (opts = {}) => ({
    type:    'pie',
    title:   opts.title    || '💰 Budget Breakdown',
    palette: opts.palette  || 'forest',
    labels:  opts.labels   || ['Marketing', 'Development', 'Operations', 'HR', 'Other'],
    datasets: [{
      label: 'Budget',
      data:  opts.data || [30, 25, 20, 15, 10],
    }],
  }),

  // ── 5. Quarterly Growth (Multi-series) ────────────────────────────────────
  'quarterly-growth': (opts = {}) => ({
    type:    'bar',
    title:   opts.title    || '📊 Quarterly Growth by Region',
    palette: opts.palette  || 'pastel',
    labels:  opts.labels   || QUARTERS,
    datasets: opts.datasets || [
      { label: 'North',  data: [14000, 16000, 19500, 22000] },
      { label: 'South',  data: [11000, 13500, 15000, 18500] },
      { label: 'East',   data: [9500,  11000, 14000, 17000] },
      { label: 'West',   data: [12000, 14500, 17500, 21000] },
    ],
  }),

  // ── 6. Performance Radar ──────────────────────────────────────────────────
  'performance-radar': (opts = {}) => ({
    type:    'radar',
    title:   opts.title    || '🕸️ Team Performance Radar',
    palette: opts.palette  || 'neon',
    labels:  opts.labels   || ['Speed', 'Quality', 'Communication', 'Creativity', 'Reliability', 'Initiative'],
    datasets: opts.datasets || [
      { label: 'Team A', data: [85, 92, 78, 90, 88, 75] },
      { label: 'Team B', data: [72, 80, 95, 65, 77, 88] },
    ],
  }),

  // ── 7. Stock Price (Line) ─────────────────────────────────────────────────
  'stock-price': (opts = {}) => ({
    type:    'line',
    title:   opts.title    || '📉 Stock Price Over Time',
    palette: opts.palette  || 'ocean',
    labels:  opts.labels   || ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'],
    datasets: [{
      label: opts.seriesLabel || 'Price ($)',
      data:  opts.data || [145, 152, 148, 165, 170, 162, 178, 185],
    }],
  }),

  // ── 8. Social Media Engagement ────────────────────────────────────────────
  'social-engagement': (opts = {}) => ({
    type:    'horizontalbar',
    title:   opts.title    || '📱 Social Media Engagement',
    palette: opts.palette  || 'sunset',
    labels:  opts.labels   || ['Instagram', 'TikTok', 'Twitter', 'Facebook', 'LinkedIn', 'YouTube'],
    datasets: [{
      label: opts.seriesLabel || 'Engagements (k)',
      data:  opts.data || [48, 72, 35, 29, 18, 55],
    }],
  }),

  // ── 9. Polar — Category Scores ────────────────────────────────────────────
  'category-scores': (opts = {}) => ({
    type:    'polar',
    title:   opts.title    || '🎯 Category Scores',
    palette: opts.palette  || 'neon',
    labels:  opts.labels   || ['UX', 'Performance', 'Security', 'Scalability', 'Cost', 'Support'],
    datasets: [{
      label: 'Score',
      data:  opts.data || [8.5, 9.2, 7.8, 8.9, 7.1, 9.0],
    }],
  }),

  // ── 10. Scatter — Correlation ─────────────────────────────────────────────
  'correlation': (opts = {}) => ({
    type:    'scatter',
    title:   opts.title    || '🔵 Advertising vs Sales Correlation',
    palette: opts.palette  || 'ocean',
    labels:  [],
    datasets: opts.datasets || [
      {
        label: 'Data Points',
        data: [
          { x: 10, y: 18 }, { x: 15, y: 25 }, { x: 20, y: 29 }, { x: 25, y: 35 },
          { x: 30, y: 38 }, { x: 35, y: 48 }, { x: 40, y: 50 }, { x: 45, y: 55 },
          { x: 50, y: 62 }, { x: 55, y: 70 }, { x: 60, y: 72 }, { x: 70, y: 85 },
        ],
      },
    ],
  }),

  // ── 11. Bubble — Market Opportunity ──────────────────────────────────────
  'market-opportunity': (opts = {}) => ({
    type:    'bubble',
    title:   opts.title    || '🫧 Market Opportunity Map',
    palette: opts.palette  || 'sunset',
    labels:  [],
    datasets: opts.datasets || [
      {
        label: 'Segment A',
        data: [{ x: 20, y: 30, r: 18 }, { x: 35, y: 50, r: 25 }],
      },
      {
        label: 'Segment B',
        data: [{ x: 55, y: 70, r: 30 }, { x: 70, y: 40, r: 15 }],
      },
      {
        label: 'Segment C',
        data: [{ x: 85, y: 60, r: 22 }, { x: 45, y: 80, r: 12 }],
      },
    ],
  }),

  // ── 12. Multi-line comparison ─────────────────────────────────────────────
  'comparison-lines': (opts = {}) => ({
    type:    'line',
    title:   opts.title    || '📊 Year-over-Year Comparison',
    palette: opts.palette  || 'ocean',
    labels:  opts.labels   || MONTHS,
    datasets: opts.datasets || [
      { label: '2023', data: [3800, 4200, 4100, 5500, 6200, 5900, 7100, 6800, 8200, 8900, 8500, 10000] },
      { label: '2024', data: [4200, 5800, 5100, 7300, 8100, 7600, 9200, 8700, 10500, 11200, 10800, 13400] },
    ],
  }),
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Get a template factory by name (case-insensitive).
 * @param {string} name
 * @returns {Function|null}
 */
function get(name) {
  const key = (name || '').toLowerCase().trim();
  return templates[key] || null;
}

/**
 * List all template names.
 * @returns {string[]}
 */
function list() {
  return Object.keys(templates);
}

module.exports = { get, list };
