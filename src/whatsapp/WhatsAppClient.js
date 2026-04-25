'use strict';

/**
 * WhatsAppClient — Wrapper around whatsapp-web.js that handles:
 *   • QR code authentication
 *   • Session persistence
 *   • Incoming message routing
 *   • Sending text + media replies
 *   • Reconnection on disconnects
 */

const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode  = require('qrcode-terminal');
const fs      = require('fs-extra');
const config  = require('../../config/default');
const logger  = require('../utils/logger');

class WhatsAppClient {
  /**
   * @param {Function} onMessage  - Async callback: (message, client) => void
   */
  constructor(onMessage) {
    this._onMessage   = onMessage;
    this._client      = null;
    this._ready       = false;
    this._retryDelay  = 5000;
  }

  // ── Build ──────────────────────────────────────────────────────────────────

  _createClient() {
    return new Client({
      authStrategy: new LocalAuth({
        dataPath: config.whatsapp.sessionPath,
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
        ],
      },
    });
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  /**
   * Initialise the WhatsApp client and attach event listeners.
   */
  async start() {
    logger.info('Starting WhatsApp client…');
    this._client = this._createClient();
    this._attachEvents();
    await this._client.initialize();
  }

  /**
   * Gracefully stop the client.
   */
  async stop() {
    if (this._client) {
      logger.info('Stopping WhatsApp client…');
      await this._client.destroy();
      this._client = null;
      this._ready  = false;
    }
  }

  // ── Event wiring ──────────────────────────────────────────────────────────

  _attachEvents() {
    const c = this._client;

    // ── QR code ─────────────────────────────────────────────────────────────
    c.on('qr', (qr) => {
      logger.info('QR code received. Scan with WhatsApp to authenticate.');
      console.log('\n');
      qrcode.generate(qr, { small: true });
      console.log('\n👆 Scan this QR code with WhatsApp (Settings → Linked Devices → Link a device)\n');
    });

    // ── Auth success ─────────────────────────────────────────────────────────
    c.on('authenticated', () => {
      logger.info('WhatsApp authentication successful. Session saved.');
    });

    // ── Auth failure ─────────────────────────────────────────────────────────
    c.on('auth_failure', (msg) => {
      logger.error(`WhatsApp authentication failed: ${msg}`);
    });

    // ── Ready ─────────────────────────────────────────────────────────────────
    c.on('ready', () => {
      this._ready = true;
      logger.info('✅ WhatsApp client is ready! Chart Boat is online.');
      console.log('\n🚢📊 Chart Boat is online and ready to generate charts!\n');
    });

    // ── Message received ──────────────────────────────────────────────────────
    c.on('message', async (msg) => {
      try {
        await this._onMessage(msg, this);
      } catch (err) {
        logger.error(`Error handling message from ${msg.from}: ${err.message}`);
      }
    });

    // ── Disconnected ──────────────────────────────────────────────────────────
    c.on('disconnected', async (reason) => {
      this._ready = false;
      logger.warn(`WhatsApp disconnected: ${reason}. Reconnecting in ${this._retryDelay / 1000}s…`);
      setTimeout(async () => {
        try {
          await this.start();
        } catch (err) {
          logger.error(`Reconnect failed: ${err.message}`);
        }
      }, this._retryDelay);
    });

    // ── Message create (outgoing) — useful for debugging ──────────────────────
    c.on('message_create', (msg) => {
      if (msg.fromMe) {
        logger.debug(`Sent message to ${msg.to}`);
      }
    });
  }

  // ── Send helpers ──────────────────────────────────────────────────────────

  /**
   * Send a plain-text message to a chat.
   *
   * @param {string} chatId  - WhatsApp chat ID (e.g. "15551234567@c.us")
   * @param {string} text    - Message text (supports WhatsApp markdown)
   */
  async sendText(chatId, text) {
    this._assertReady();
    await this._client.sendMessage(chatId, text);
    logger.debug(`Text sent to ${chatId}`);
  }

  /**
   * Send an image (as Buffer or file path) with an optional caption.
   *
   * @param {string}          chatId   - WhatsApp chat ID
   * @param {Buffer|string}   image    - PNG buffer or absolute file path
   * @param {string}          [caption]
   */
  async sendImage(chatId, image, caption = '') {
    this._assertReady();

    let media;
    if (Buffer.isBuffer(image)) {
      media = new MessageMedia('image/png', image.toString('base64'), 'chart.png');
    } else {
      // File path
      const buffer = await fs.readFile(image);
      media = new MessageMedia('image/png', buffer.toString('base64'), 'chart.png');
    }

    await this._client.sendMessage(chatId, media, { caption });
    logger.debug(`Image sent to ${chatId} (caption: "${caption.slice(0, 40)}")`);
  }

  /**
   * Reply to a specific message with text.
   *
   * @param {Object} msg   - whatsapp-web.js Message object
   * @param {string} text
   */
  async replyText(msg, text) {
    await msg.reply(text);
    logger.debug(`Text reply sent to ${msg.from}`);
  }

  /**
   * Reply to a specific message with an image.
   *
   * @param {Object}          msg
   * @param {Buffer|string}   image
   * @param {string}          [caption]
   */
  async replyImage(msg, image, caption = '') {
    this._assertReady();

    let media;
    if (Buffer.isBuffer(image)) {
      media = new MessageMedia('image/png', image.toString('base64'), 'chart.png');
    } else {
      const buffer = await fs.readFile(image);
      media = new MessageMedia('image/png', buffer.toString('base64'), 'chart.png');
    }

    await msg.reply(media, undefined, { caption });
    logger.debug(`Image reply sent to ${msg.from}`);
  }

  // ── Accessors ─────────────────────────────────────────────────────────────

  get isReady() { return this._ready; }

  get rawClient() { return this._client; }

  // ── Internal ──────────────────────────────────────────────────────────────

  _assertReady() {
    if (!this._ready) throw new Error('WhatsApp client is not ready yet.');
  }
}

module.exports = WhatsAppClient;
