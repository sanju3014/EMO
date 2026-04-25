'use strict';

/**
 * Helpers — Shared utility functions for Chart Boat.
 */

/**
 * Parse a comma-separated list of numbers from a string.
 * e.g. "10, 20, 30.5, 40" → [10, 20, 30.5, 40]
 */
function parseNumbers(str) {
  return str
    .split(/[\s,;|]+/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter(n => !isNaN(n));
}

/**
 * Parse a comma-separated list of labels.
 * e.g. "Jan, Feb, Mar" → ['Jan', 'Feb', 'Mar']
 */
function parseLabels(str) {
  return str
    .split(/[,;|]+/)
    .map(s => s.trim())
    .filter(Boolean);
}

/**
 * Truncate a string to a maximum length, appending "…" if needed.
 */
function truncate(str, max = 80) {
  return str.length <= max ? str : str.slice(0, max - 1) + '…';
}

/**
 * Generate a short unique ID.
 */
function shortId() {
  return Math.random().toString(36).slice(2, 8);
}

/**
 * Format bytes to a human-readable string.
 */
function formatBytes(bytes) {
  if (bytes < 1024)       return `${bytes} B`;
  if (bytes < 1024 ** 2)  return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

/**
 * Sleep for a given number of milliseconds.
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Wrap an async function so errors are caught and returned as { ok, error }.
 */
async function safe(fn) {
  try {
    const result = await fn();
    return { ok: true, result };
  } catch (error) {
    return { ok: false, error };
  }
}

module.exports = { parseNumbers, parseLabels, truncate, shortId, formatBytes, sleep, safe };
