'use strict';

/**
 * AIInterpreter — Optional OpenAI-powered natural language → chart spec converter.
 *
 * When OPENAI_API_KEY is set this module lets users describe charts in plain
 * English and the AI returns a structured JSON spec that ChartEngine can render.
 *
 * If the API key is not set, the module gracefully returns null (the bot falls
 * back to the rule-based CommandParser).
 */

const config = require('../../config/default');
const logger = require('../utils/logger');
const { SUPPORTED_TYPES } = require('../charts/ChartEngine');

let openaiClient = null;

function getOpenAI() {
  if (!config.openai.enabled) return null;
  if (!openaiClient) {
    const { OpenAI } = require('openai');
    openaiClient = new OpenAI({ apiKey: config.openai.apiKey });
  }
  return openaiClient;
}

// ── System prompt ─────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `
You are Chart Boat, a creative data-visualisation assistant embedded in WhatsApp.
Your job is to convert a user's natural-language request into a valid JSON chart specification.

SUPPORTED CHART TYPES: ${SUPPORTED_TYPES.join(', ')}
SUPPORTED PALETTES: ocean, sunset, forest, neon, pastel, mono

Return ONLY valid JSON (no markdown code fences, no prose) matching this schema:
{
  "type": "<chart-type>",
  "title": "<short descriptive title with an appropriate emoji>",
  "labels": ["<label1>", "<label2>", ...],
  "palette": "<palette-name>",
  "datasets": [
    { "label": "<series-name>", "data": [<number>, ...] }
  ]
}

Rules:
- Choose the most appropriate chart type for the data described.
- Invent realistic, varied sample data if the user hasn't provided specific numbers.
- Keep labels short (≤ 10 chars each).
- Choose a palette that matches the mood or topic.
- If the user's request is about finance/business → ocean or forest.
- If it's about social media / trends → neon or sunset.
- If it's about demographics / health → pastel.
- Use realistic and meaningful values (not all the same).
- For scatter/bubble charts omit "labels" and use [{x,y}] or [{x,y,r}] data format.
`.trim();

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Attempt to interpret a natural-language message as a chart spec using OpenAI.
 *
 * @param {string} message - The user's plain-English chart request.
 * @returns {Promise<Object|null>} Chart spec object, or null if AI is disabled / failed.
 */
async function interpret(message) {
  const openai = getOpenAI();
  if (!openai) return null;

  try {
    logger.info(`AI interpreting: "${message.slice(0, 80)}…"`);

    const response = await openai.chat.completions.create({
      model:       config.openai.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user',   content: message },
      ],
      temperature:  0.7,
      max_tokens:   800,
      response_format: { type: 'json_object' },
    });

    const raw  = response.choices[0]?.message?.content || '';
    const spec = JSON.parse(raw);

    // Basic validation
    if (!spec.type || !SUPPORTED_TYPES.includes(spec.type)) {
      logger.warn(`AI returned unsupported type: ${spec.type}`);
      return null;
    }
    if (!Array.isArray(spec.datasets) || spec.datasets.length === 0) {
      logger.warn('AI returned no datasets');
      return null;
    }

    logger.info(`AI produced "${spec.type}" chart: "${spec.title}"`);
    return spec;

  } catch (err) {
    logger.error(`AIInterpreter error: ${err.message}`);
    return null;
  }
}

/**
 * Check whether AI interpretation is available.
 */
function isEnabled() {
  return config.openai.enabled;
}

module.exports = { interpret, isEnabled };
