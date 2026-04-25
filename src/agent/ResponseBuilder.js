'use strict';

/**
 * ResponseBuilder — Generates text responses for the WhatsApp bot.
 *
 * All message text lives here so it's easy to update copy without touching logic.
 */

const { SUPPORTED_TYPES }  = require('../charts/ChartEngine');
const { list: listTemplates } = require('../charts/ChartTemplates');
const config = require('../../config/default');

const PALETTES = Object.keys(config.chart.palettes);
const PREFIX   = config.whatsapp.commandPrefix;

// ─── Help message ─────────────────────────────────────────────────────────────
function helpMessage() {
  return [
    `🚢 *Chart Boat — Creative Chart Agent*`,
    ``,
    `I can generate beautiful charts and send them right here in WhatsApp! 📊`,
    ``,
    `*── Basic Syntax ─────────────────────────────────*`,
    `\`${PREFIX} <type> "<title>" labels:<l1,l2,...> data:<n1,n2,...> [palette:<name>]\``,
    ``,
    `*── Chart Types ─────────────────────────────────*`,
    SUPPORTED_TYPES.map(t => `  • \`${t}\``).join('\n'),
    ``,
    `*── Quick Chart (no labels needed) ──────────────*`,
    `\`${PREFIX} quick <type> <n1> <n2> <n3> ...\``,
    `_Example:_ \`${PREFIX} quick bar 10 20 15 40 35\``,
    ``,
    `*── Templates ───────────────────────────────────*`,
    `\`${PREFIX} template <name>\``,
    `\`${PREFIX} templates\`  — list all templates`,
    ``,
    `*── Colour Palettes ─────────────────────────────*`,
    PALETTES.map(p => `  • \`${p}\``).join('  '),
    `\`${PREFIX} palettes\`  — list palette info`,
    ``,
    `*── Examples ────────────────────────────────────*`,
    `\`${PREFIX} bar "Monthly Sales" labels:Jan,Feb,Mar data:1200,1500,900\``,
    `\`${PREFIX} pie "Budget" labels:Dev,Ops,HR data:50,30,20 palette:sunset\``,
    `\`${PREFIX} template sales-trend\``,
    `\`${PREFIX} quick line 5 12 8 19 22 17\``,
    ``,
    `_Send_ \`${PREFIX} templates\` _to browse ready-made charts._`,
  ].join('\n');
}

// ─── Templates list ───────────────────────────────────────────────────────────
function templatesMessage() {
  const names = listTemplates();
  return [
    `📋 *Available Chart Templates*`,
    ``,
    names.map((n, i) => `${i + 1}. \`${n}\``).join('\n'),
    ``,
    `*Usage:*`,
    `\`${PREFIX} template <name>\``,
    `\`${PREFIX} template <name> palette:<name> data:<n1,n2,...>\``,
    ``,
    `_Example:_ \`${PREFIX} template market-share palette:neon\``,
  ].join('\n');
}

// ─── Palettes list ────────────────────────────────────────────────────────────
function palettesMessage() {
  const descriptions = {
    ocean:  'Deep blues & purples — professional, trustworthy',
    sunset: 'Warm reds, oranges & pinks — energetic, vibrant',
    forest: 'Rich greens — natural, calming, environmental',
    neon:   'Electric brights — bold, tech-forward, modern',
    pastel: 'Soft muted tones — friendly, health, lifestyle',
    mono:   'Greyscale — elegant, minimal, print-friendly',
  };
  return [
    `🎨 *Colour Palettes*`,
    ``,
    PALETTES.map(p => `• *${p}* — ${descriptions[p] || ''}`).join('\n'),
    ``,
    `*Usage:* add \`palette:<name>\` to any chart command.`,
    `_Example:_ \`${PREFIX} bar "Data" labels:A,B,C data:10,20,30 palette:neon\``,
  ].join('\n');
}

// ─── Success message (sent alongside the chart image) ─────────────────────────
function chartSuccessMessage(spec, templateName) {
  const parts = [
    `✅ Here's your *${spec.title || spec.type + ' chart'}*`,
  ];
  if (templateName) parts.push(`_Template: ${templateName}_`);
  parts.push(`_Type: ${spec.type} · Palette: ${spec.palette || 'ocean'}_`);
  parts.push(``, `💡 _Send \`${PREFIX} help\` for more options._`);
  return parts.join('\n');
}

// ─── Error message ────────────────────────────────────────────────────────────
function errorMessage(detail) {
  return [
    `❌ *Oops!*`,
    ``,
    detail,
    ``,
    `💬 Send \`${PREFIX} help\` for usage instructions.`,
  ].join('\n');
}

// ─── Welcome / greeting message ───────────────────────────────────────────────
function welcomeMessage() {
  return [
    `👋 *Hey there! I'm Chart Boat* 🚢📊`,
    ``,
    `I generate beautiful charts and send them directly in WhatsApp!`,
    ``,
    `Send \`${PREFIX} help\` to see all available commands,`,
    `or try a quick example:`,
    `\`${PREFIX} quick bar 42 67 53 88 71\``,
  ].join('\n');
}

// ─── Unauthorised message ─────────────────────────────────────────────────────
function unauthorisedMessage() {
  return `🔒 Sorry, you are not authorised to use Chart Boat.`;
}

// ─── Generating... reaction ───────────────────────────────────────────────────
function thinkingMessage(chartType) {
  const emojis = {
    bar: '📊', line: '📈', area: '🌊', pie: '🥧', doughnut: '🍩',
    radar: '🕸️', polar: '🌀', scatter: '🔵', bubble: '🫧', horizontalbar: '📊',
  };
  const emoji = emojis[chartType] || '📊';
  return `${emoji} _Generating your chart… please wait._`;
}

module.exports = {
  helpMessage,
  templatesMessage,
  palettesMessage,
  chartSuccessMessage,
  errorMessage,
  welcomeMessage,
  unauthorisedMessage,
  thinkingMessage,
};
