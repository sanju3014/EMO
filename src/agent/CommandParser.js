'use strict';

/**
 * CommandParser — Turns a raw WhatsApp message into a structured chart command.
 *
 * Supported command syntax (all case-insensitive):
 *
 *   !chart help
 *   !chart templates
 *   !chart <type> "<title>" labels:<l1,l2,...> data:<n1,n2,...> [palette:<name>]
 *   !chart template <name> [data:<n1,n2,...>] [title:"..."] [palette:<name>]
 *   !chart quick <type> <n1> <n2> <n3> ...   (quick bare-number shorthand)
 *
 * Examples:
 *   !chart bar "Monthly Revenue" labels:Jan,Feb,Mar data:1200,1500,900 palette:sunset
 *   !chart pie "Market Share" labels:A,B,C data:40,35,25
 *   !chart template sales-trend
 *   !chart quick line 10 20 15 40 35 50
 */

const { parseNumbers, parseLabels } = require('../utils/helpers');
const { SUPPORTED_TYPES }          = require('../charts/ChartEngine');
const ChartTemplates               = require('../charts/ChartTemplates');

// ── Regex helpers ─────────────────────────────────────────────────────────────

// Extract a named parameter: key:value  or  key:"quoted value"
function extractParam(text, key) {
  // quoted
  const quotedRe = new RegExp(`${key}:"([^"]*)"`, 'i');
  const qMatch   = text.match(quotedRe);
  if (qMatch) return qMatch[1].trim();
  // unquoted (stops at whitespace)
  const plainRe  = new RegExp(`${key}:([^\\s]+)`, 'i');
  const pMatch   = text.match(plainRe);
  if (pMatch) return pMatch[1].trim();
  return null;
}

// Remove all named parameters from the text
function stripParams(text) {
  return text
    .replace(/\w+:"[^"]*"/g, '')
    .replace(/\w+:[^\s]+/g, '')
    .trim();
}

// Extract a quoted title from the beginning of the text
function extractTitle(text) {
  const m = text.match(/^"([^"]+)"/);
  return m ? m[1] : null;
}

// ── Main parse function ────────────────────────────────────────────────────────

/**
 * Parse a raw message body into a command object.
 *
 * @param {string} rawMessage  - The full message text (including prefix)
 * @param {string} prefix      - The bot command prefix (e.g. "!chart")
 * @returns {{ kind, ...payload } | null}
 *   Returns null if the message does not start with the prefix.
 *   Returns { kind: 'error', message } for malformed commands.
 *   Returns { kind: 'help' | 'templates' | 'chart', spec, ... } for valid commands.
 */
function parse(rawMessage, prefix = '!chart') {
  const lowerMsg   = rawMessage.trim().toLowerCase();
  const lowerPrefix = prefix.toLowerCase();

  if (!lowerMsg.startsWith(lowerPrefix)) return null;

  // Strip prefix and trim
  const body = rawMessage.trim().slice(prefix.length).trim();

  if (!body) return { kind: 'help' };

  const bodyLower = body.toLowerCase();

  // ── help ──────────────────────────────────────────────────────────────────
  if (bodyLower === 'help' || bodyLower === 'h' || bodyLower === '?') {
    return { kind: 'help' };
  }

  // ── templates ─────────────────────────────────────────────────────────────
  if (bodyLower === 'templates' || bodyLower === 'template list' || bodyLower === 'list') {
    return { kind: 'templates' };
  }

  // ── palettes ──────────────────────────────────────────────────────────────
  if (bodyLower === 'palettes' || bodyLower === 'colors' || bodyLower === 'colours') {
    return { kind: 'palettes' };
  }

  // ── template <name> [opts] ─────────────────────────────────────────────────
  if (bodyLower.startsWith('template ')) {
    const rest = body.slice(9).trim();
    const parts = rest.split(/\s+/);
    const name  = parts[0].toLowerCase();

    if (!ChartTemplates.get(name)) {
      return {
        kind: 'error',
        message: `Unknown template *"${name}"*.\n\nSend \`${prefix} templates\` to see available templates.`,
      };
    }

    const opts = {};
    const title   = extractParam(rest, 'title');
    const rawData = extractParam(rest, 'data');
    const palette = extractParam(rest, 'palette');
    const rawLabels = extractParam(rest, 'labels');

    if (title)      opts.title   = title;
    if (palette)    opts.palette = palette;
    if (rawData)    opts.data    = parseNumbers(rawData);
    if (rawLabels)  opts.labels  = parseLabels(rawLabels);

    const spec = ChartTemplates.get(name)(opts);
    return { kind: 'chart', spec, templateName: name };
  }

  // ── quick <type> <n1> <n2> ... ────────────────────────────────────────────
  if (bodyLower.startsWith('quick ')) {
    const rest  = body.slice(6).trim();
    const parts = rest.split(/\s+/);
    const type  = parts[0].toLowerCase();

    if (!SUPPORTED_TYPES.includes(type)) {
      return {
        kind: 'error',
        message: `Unknown chart type *"${type}"*.\n\nSupported: ${SUPPORTED_TYPES.join(', ')}`,
      };
    }

    const numbers = parseNumbers(parts.slice(1).join(' '));
    if (numbers.length === 0) {
      return { kind: 'error', message: 'Please provide at least one number after the chart type.' };
    }

    const labels = numbers.map((_, i) => `Item ${i + 1}`);
    const spec = {
      type,
      title:    `Quick ${type.charAt(0).toUpperCase() + type.slice(1)} Chart`,
      labels,
      datasets: [{ label: 'Data', data: numbers }],
      palette:  'ocean',
    };
    return { kind: 'chart', spec };
  }

  // ── <type> [title] labels:... data:... [palette:...] ─────────────────────
  const firstWord = body.split(/\s+/)[0].toLowerCase();
  if (SUPPORTED_TYPES.includes(firstWord)) {
    const rest = body.slice(firstWord.length).trim();

    // Extract named params
    const rawLabels = extractParam(rest, 'labels');
    const rawData   = extractParam(rest, 'data');
    const palette   = extractParam(rest, 'palette');
    const rawSeries = extractParam(rest, 'series'); // number of series for random gen

    // Extract title from what remains after stripping params
    const strippedRest = stripParams(rest);
    const title = extractTitle(strippedRest) || strippedRest.replace(/^"|"$/g, '').trim() || null;

    // Validate data
    if (!rawData) {
      return {
        kind: 'error',
        message: [
          `⚠️ Please provide data with \`data:<numbers>\`.`,
          ``,
          `Example:`,
          `\`${prefix} ${firstWord} "${title || 'My Chart'}" labels:Jan,Feb,Mar data:100,200,150\``,
        ].join('\n'),
      };
    }

    const data   = parseNumbers(rawData);
    const labels = rawLabels
      ? parseLabels(rawLabels)
      : data.map((_, i) => `Item ${i + 1}`);

    const spec = {
      type:    firstWord,
      title:   title || `${firstWord.charAt(0).toUpperCase() + firstWord.slice(1)} Chart`,
      labels,
      palette: palette || 'ocean',
      datasets: [{ label: 'Data', data }],
    };

    return { kind: 'chart', spec };
  }

  // ── Unknown ────────────────────────────────────────────────────────────────
  return {
    kind: 'error',
    message: [
      `❓ I didn't understand that command.`,
      ``,
      `Send \`${prefix} help\` for usage instructions.`,
    ].join('\n'),
  };
}

module.exports = { parse };
