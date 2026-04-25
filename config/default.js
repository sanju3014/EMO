'use strict';

/**
 * Chart Boat Agent — Default Configuration
 *
 * Values here are overridden by environment variables where applicable.
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

module.exports = {
  // ── WhatsApp ───────────────────────────────────────────────────────────────
  whatsapp: {
    sessionPath: process.env.WA_SESSION_PATH || path.resolve(__dirname, '../sessions/whatsapp-session'),
    commandPrefix: process.env.COMMAND_PREFIX || '!chart',
    allowedNumbers: process.env.ALLOWED_NUMBERS
      ? process.env.ALLOWED_NUMBERS.split(',').map(n => n.trim())
      : [],
  },

  // ── OpenAI / AI Layer ──────────────────────────────────────────────────────
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    enabled: Boolean(process.env.OPENAI_API_KEY),
  },

  // ── Chart Engine ───────────────────────────────────────────────────────────
  chart: {
    outputDir: process.env.CHART_OUTPUT_DIR || path.resolve(__dirname, '../output/charts'),
    width: 900,
    height: 550,
    devicePixelRatio: 2,
    // Built-in creative colour palettes
    palettes: {
      ocean:   ['#003f5c', '#2f4b7c', '#665191', '#a05195', '#d45087', '#f95d6a', '#ff7c43', '#ffa600'],
      sunset:  ['#ff6b6b', '#feca57', '#48dbfb', '#ff9ff3', '#54a0ff', '#5f27cd', '#00d2d3', '#ff9f43'],
      forest:  ['#2d6a4f', '#40916c', '#52b788', '#74c69d', '#95d5b2', '#b7e4c7', '#d8f3dc', '#081c15'],
      neon:    ['#f72585', '#7209b7', '#3a0ca3', '#4361ee', '#4cc9f0', '#80ffdb', '#72efdd', '#64dfdf'],
      pastel:  ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'],
      mono:    ['#212529', '#343a40', '#495057', '#6c757d', '#adb5bd', '#ced4da', '#dee2e6', '#f8f9fa'],
    },
    defaultPalette: 'ocean',
    fontFamily: 'Arial, sans-serif',
    fontSize: 14,
  },

  // ── Scheduled Reports ─────────────────────────────────────────────────────
  scheduler: {
    enabled: process.env.ENABLE_SCHEDULED_REPORTS === 'true',
    cron: process.env.SCHEDULE_CRON || '0 8 * * *',
    chatId: process.env.SCHEDULE_CHAT_ID || '',
  },

  // ── Logging ────────────────────────────────────────────────────────────────
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || path.resolve(__dirname, '../logs/chartboat.log'),
  },
};
