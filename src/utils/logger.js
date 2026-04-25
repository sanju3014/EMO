'use strict';

/**
 * Logger — Winston-based logging utility for Chart Boat.
 */

const winston = require('winston');
const fs      = require('fs-extra');
const path    = require('path');
const config  = require('../../config/default');

// Ensure log directory exists
const logDir = path.dirname(config.logging.file);
fs.ensureDirSync(logDir);

const { combine, timestamp, colorize, printf, errors } = winston.format;

const consoleFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}] ${stack || message}`;
});

const logger = winston.createLogger({
  level: config.logging.level,
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  ),
  transports: [
    // Console — colourised
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'HH:mm:ss' }),
        consoleFormat,
      ),
    }),
    // File — plain text
    new winston.transports.File({
      filename: config.logging.file,
      maxsize:  5 * 1024 * 1024, // 5 MB
      maxFiles: 3,
      tailable: true,
    }),
  ],
});

module.exports = logger;
