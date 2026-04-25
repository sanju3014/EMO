'use strict';

/**
 * ChartEngine — Core chart rendering module for Chart Boat.
 *
 * Uses chartjs-node-canvas to render Chart.js charts server-side and
 * returns a PNG Buffer (or writes to disk) ready to be sent over WhatsApp.
 *
 * Supported chart types:
 *   bar | horizontalbar | line | area | pie | doughnut | radar | polar | scatter | bubble
 */

const { ChartJSNodeCanvas } = require('chartjs-node-canvas');
const path  = require('path');
const fs    = require('fs-extra');
const config = require('../../config/default');
const logger = require('../utils/logger');

// ─── Renderer singleton ───────────────────────────────────────────────────────
let _renderer = null;

function getRenderer() {
  if (!_renderer) {
    _renderer = new ChartJSNodeCanvas({
      width:  config.chart.width,
      height: config.chart.height,
      backgroundColour: 'white',
      chartCallback: (ChartJS) => {
        // Register all chart types + helpers available in Chart.js v4
        ChartJS.defaults.font.family = config.chart.fontFamily;
        ChartJS.defaults.font.size   = config.chart.fontSize;
      },
    });
  }
  return _renderer;
}

// ─── Palette helper ────────────────────────────────────────────────────────────
function resolvePalette(paletteName, count) {
  const palettes = config.chart.palettes;
  const name     = paletteName && palettes[paletteName] ? paletteName : config.chart.defaultPalette;
  const colours  = palettes[name];
  // Cycle colours if we need more than the palette provides
  const out = [];
  for (let i = 0; i < count; i++) out.push(colours[i % colours.length]);
  return out;
}

// ─── Hex → rgba helper ────────────────────────────────────────────────────────
function hexToRgba(hex, alpha = 1) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ─── Chart type builders ──────────────────────────────────────────────────────

/**
 * Build a Chart.js configuration object from a normalised chart spec.
 *
 * @param {Object} spec
 * @param {string} spec.type        - Chart type keyword
 * @param {string} spec.title       - Chart title
 * @param {string[]} spec.labels    - X-axis / category labels
 * @param {Array}  spec.datasets    - Array of { label, data } objects
 * @param {string} spec.palette     - Colour palette name
 * @param {Object} [spec.options]   - Extra Chart.js options (merged on top)
 * @returns {Object} Chart.js configuration
 */
function buildChartConfig(spec) {
  const { type, title, labels, datasets, palette, options: extraOpts = {} } = spec;

  const colours = resolvePalette(palette, datasets.length > 1 ? datasets.length : (labels || []).length);

  let chartType;
  let datasetsConfig;
  let scalesConfig = {};

  switch (type) {

    // ── Bar ──────────────────────────────────────────────────────────────────
    case 'bar':
      chartType = 'bar';
      datasetsConfig = datasets.map((ds, i) => ({
        label:           ds.label || `Series ${i + 1}`,
        data:            ds.data,
        backgroundColor: datasets.length === 1
          ? colours.map(c => hexToRgba(c, 0.85))
          : hexToRgba(colours[i], 0.85),
        borderColor:     datasets.length === 1
          ? colours
          : colours[i],
        borderWidth:     2,
        borderRadius:    6,
      }));
      scalesConfig = {
        x: { grid: { display: false } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' }, beginAtZero: true },
      };
      break;

    // ── Horizontal Bar ───────────────────────────────────────────────────────
    case 'horizontalbar':
      chartType = 'bar';
      datasetsConfig = datasets.map((ds, i) => ({
        label:           ds.label || `Series ${i + 1}`,
        data:            ds.data,
        backgroundColor: colours.map(c => hexToRgba(c, 0.85)),
        borderColor:     colours,
        borderWidth:     2,
        borderRadius:    6,
      }));
      scalesConfig = {
        x: { grid: { color: 'rgba(0,0,0,0.05)' }, beginAtZero: true },
        y: { grid: { display: false } },
      };
      // indexAxis turns bar → horizontal bar in Chart.js v4
      extraOpts.indexAxis = 'y';
      break;

    // ── Line ─────────────────────────────────────────────────────────────────
    case 'line':
      chartType = 'line';
      datasetsConfig = datasets.map((ds, i) => ({
        label:           ds.label || `Series ${i + 1}`,
        data:            ds.data,
        borderColor:     colours[i % colours.length],
        backgroundColor: hexToRgba(colours[i % colours.length], 0.1),
        borderWidth:     3,
        pointRadius:     5,
        pointHoverRadius: 7,
        tension:         0.4,
        fill:            false,
      }));
      scalesConfig = {
        x: { grid: { color: 'rgba(0,0,0,0.05)' } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' }, beginAtZero: false },
      };
      break;

    // ── Area (filled line) ───────────────────────────────────────────────────
    case 'area':
      chartType = 'line';
      datasetsConfig = datasets.map((ds, i) => ({
        label:           ds.label || `Series ${i + 1}`,
        data:            ds.data,
        borderColor:     colours[i % colours.length],
        backgroundColor: hexToRgba(colours[i % colours.length], 0.35),
        borderWidth:     3,
        pointRadius:     4,
        tension:         0.4,
        fill:            true,
      }));
      scalesConfig = {
        x: { grid: { color: 'rgba(0,0,0,0.05)' } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' }, beginAtZero: true },
      };
      break;

    // ── Pie ───────────────────────────────────────────────────────────────────
    case 'pie':
      chartType = 'pie';
      datasetsConfig = [{
        data:            datasets[0].data,
        backgroundColor: colours.map(c => hexToRgba(c, 0.9)),
        borderColor:     '#ffffff',
        borderWidth:     3,
        hoverOffset:     10,
      }];
      break;

    // ── Doughnut ─────────────────────────────────────────────────────────────
    case 'doughnut':
      chartType = 'doughnut';
      datasetsConfig = [{
        data:            datasets[0].data,
        backgroundColor: colours.map(c => hexToRgba(c, 0.9)),
        borderColor:     '#ffffff',
        borderWidth:     3,
        hoverOffset:     10,
      }];
      break;

    // ── Radar ─────────────────────────────────────────────────────────────────
    case 'radar':
      chartType = 'radar';
      datasetsConfig = datasets.map((ds, i) => ({
        label:           ds.label || `Series ${i + 1}`,
        data:            ds.data,
        borderColor:     colours[i % colours.length],
        backgroundColor: hexToRgba(colours[i % colours.length], 0.25),
        borderWidth:     2,
        pointRadius:     4,
      }));
      break;

    // ── Polar Area ────────────────────────────────────────────────────────────
    case 'polar':
      chartType = 'polarArea';
      datasetsConfig = [{
        data:            datasets[0].data,
        backgroundColor: colours.map(c => hexToRgba(c, 0.75)),
        borderColor:     colours,
        borderWidth:     2,
      }];
      break;

    // ── Scatter ───────────────────────────────────────────────────────────────
    case 'scatter':
      chartType = 'scatter';
      // data must be [{x, y}] pairs
      datasetsConfig = datasets.map((ds, i) => ({
        label:           ds.label || `Series ${i + 1}`,
        data:            ds.data,
        backgroundColor: hexToRgba(colours[i % colours.length], 0.75),
        borderColor:     colours[i % colours.length],
        borderWidth:     1,
        pointRadius:     6,
      }));
      scalesConfig = {
        x: { grid: { color: 'rgba(0,0,0,0.05)' } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' } },
      };
      break;

    // ── Bubble ────────────────────────────────────────────────────────────────
    case 'bubble':
      chartType = 'bubble';
      // data must be [{x, y, r}] objects
      datasetsConfig = datasets.map((ds, i) => ({
        label:           ds.label || `Series ${i + 1}`,
        data:            ds.data,
        backgroundColor: hexToRgba(colours[i % colours.length], 0.65),
        borderColor:     colours[i % colours.length],
        borderWidth:     1,
      }));
      scalesConfig = {
        x: { grid: { color: 'rgba(0,0,0,0.05)' } },
        y: { grid: { color: 'rgba(0,0,0,0.05)' } },
      };
      break;

    default:
      throw new Error(`Unsupported chart type: "${type}"`);
  }

  // ── Assemble final config ──────────────────────────────────────────────────
  return {
    type: chartType,
    data: {
      labels:   labels || [],
      datasets: datasetsConfig,
    },
    options: {
      responsive:          false,
      animation:           false,
      plugins: {
        legend: {
          display:  true,
          position: 'bottom',
          labels:   { padding: 20, usePointStyle: true },
        },
        title: {
          display:  Boolean(title),
          text:     title || '',
          font:     { size: 20, weight: 'bold' },
          padding:  { top: 10, bottom: 20 },
          color:    '#222222',
        },
      },
      scales: Object.keys(scalesConfig).length > 0 ? scalesConfig : undefined,
      ...extraOpts,
    },
  };
}

// ─── Public API ────────────────────────────────────────────────────────────────

/**
 * Render a chart and return a PNG Buffer.
 *
 * @param {Object} spec  - Normalised chart spec (see buildChartConfig)
 * @returns {Promise<Buffer>}
 */
async function renderToBuffer(spec) {
  const chartConfig = buildChartConfig(spec);
  const renderer    = getRenderer();
  logger.debug(`Rendering "${spec.type}" chart: "${spec.title}"`);
  return renderer.renderToBuffer(chartConfig);
}

/**
 * Render a chart and write the PNG to disk, returning the file path.
 *
 * @param {Object} spec  - Normalised chart spec
 * @param {string} [filename] - Optional filename (auto-generated if omitted)
 * @returns {Promise<string>} Absolute path of the written PNG
 */
async function renderToFile(spec, filename) {
  const buffer  = await renderToBuffer(spec);
  const outDir  = config.chart.outputDir;
  await fs.ensureDir(outDir);

  const fname   = filename || `chart_${Date.now()}_${spec.type}.png`;
  const outPath = path.join(outDir, fname);
  await fs.writeFile(outPath, buffer);
  logger.info(`Chart saved: ${outPath}`);
  return outPath;
}

/**
 * List of all supported chart type keywords (for help messages).
 */
const SUPPORTED_TYPES = [
  'bar', 'horizontalbar', 'line', 'area',
  'pie', 'doughnut', 'radar', 'polar',
  'scatter', 'bubble',
];

module.exports = { renderToBuffer, renderToFile, SUPPORTED_TYPES, resolvePalette };
