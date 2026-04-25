'use strict';

/**
 * MessageHandler — Routes incoming WhatsApp messages to the appropriate handler.
 *
 * Flow:
 *   1. Check if the sender is allowed.
 *   2. Try rule-based CommandParser.
 *   3. If parser returns null AND OpenAI is enabled → try AIInterpreter.
 *   4. Render the chart and send it back.
 */

const config          = require('../../config/default');
const logger          = require('../utils/logger');
const { parse }       = require('../agent/CommandParser');
const { interpret, isEnabled: aiEnabled } = require('../agent/AIInterpreter');
const ChartEngine     = require('../charts/ChartEngine');
const Responses       = require('../agent/ResponseBuilder');

class MessageHandler {
  /**
   * @param {import('./WhatsAppClient')} whatsappClient
   */
  constructor(whatsappClient) {
    this._wa      = whatsappClient;
    this._prefix  = config.whatsapp.commandPrefix;
    this._allowed = config.whatsapp.allowedNumbers; // [] means allow all
  }

  // ── Main entry point ──────────────────────────────────────────────────────

  /**
   * Handle an incoming whatsapp-web.js Message object.
   *
   * @param {Object} msg  - whatsapp-web.js Message
   * @param {Object} _wa  - WhatsAppClient (same as this._wa, passed by the caller)
   */
  async handle(msg, _wa) {
    const body   = (msg.body || '').trim();
    const from   = msg.from;
    const isGroup = msg.isGroupMsg || from.endsWith('@g.us');

    // In group chats only respond when the prefix is used
    if (isGroup && !body.toLowerCase().startsWith(this._prefix.toLowerCase())) {
      return;
    }

    // Access control
    if (!this._isAllowed(from)) {
      logger.warn(`Unauthorised access attempt from ${from}`);
      await this._wa.replyText(msg, Responses.unauthorisedMessage());
      return;
    }

    logger.info(`Message from ${from}: "${body.slice(0, 100)}"`);

    // ── 1. Rule-based parser ─────────────────────────────────────────────────
    const command = parse(body, this._prefix);

    if (command) {
      await this._executeCommand(command, msg);
      return;
    }

    // ── 2. AI interpreter fallback ────────────────────────────────────────────
    // The message didn't start with the prefix (private chat only) → try AI
    if (aiEnabled() && !isGroup) {
      await this._handleAI(body, msg);
      return;
    }

    // ── 3. Private chat welcome nudge (if no prefix & no AI) ─────────────────
    if (!isGroup && !body.toLowerCase().startsWith(this._prefix.toLowerCase())) {
      await this._wa.replyText(msg, Responses.welcomeMessage());
    }
  }

  // ── Command dispatcher ────────────────────────────────────────────────────

  async _executeCommand(command, msg) {
    switch (command.kind) {
      case 'help':
        await this._wa.replyText(msg, Responses.helpMessage());
        break;

      case 'templates':
        await this._wa.replyText(msg, Responses.templatesMessage());
        break;

      case 'palettes':
        await this._wa.replyText(msg, Responses.palettesMessage());
        break;

      case 'chart':
        await this._renderAndSend(command.spec, command.templateName, msg);
        break;

      case 'error':
        await this._wa.replyText(msg, Responses.errorMessage(command.message));
        break;

      default:
        logger.warn(`Unknown command kind: ${command.kind}`);
    }
  }

  // ── Chart rendering ────────────────────────────────────────────────────────

  async _renderAndSend(spec, templateName, msg) {
    // Send a "thinking" acknowledgement first
    try {
      await this._wa.replyText(msg, Responses.thinkingMessage(spec.type));
    } catch (_) {
      // Non-critical – continue
    }

    try {
      const buffer  = await ChartEngine.renderToBuffer(spec);
      const caption = Responses.chartSuccessMessage(spec, templateName);
      await this._wa.replyImage(msg, buffer, caption);
      logger.info(`Chart "${spec.title}" sent to ${msg.from}`);
    } catch (err) {
      logger.error(`Chart render error: ${err.message}`);
      await this._wa.replyText(
        msg,
        Responses.errorMessage(`Chart generation failed: ${err.message}`),
      );
    }
  }

  // ── AI fallback ───────────────────────────────────────────────────────────

  async _handleAI(text, msg) {
    try {
      await this._wa.replyText(msg, '🤖 _Interpreting your request with AI…_');
      const spec = await interpret(text);

      if (!spec) {
        await this._wa.replyText(msg, Responses.welcomeMessage());
        return;
      }

      await this._renderAndSend(spec, null, msg);
    } catch (err) {
      logger.error(`AI handler error: ${err.message}`);
      await this._wa.replyText(msg, Responses.welcomeMessage());
    }
  }

  // ── Access control ────────────────────────────────────────────────────────

  _isAllowed(from) {
    if (this._allowed.length === 0) return true; // open access
    const number = from.replace(/@.*$/, '');
    return this._allowed.some(n => n === number || from === n);
  }
}

module.exports = MessageHandler;
