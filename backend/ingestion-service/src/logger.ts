import winston from "winston";
import path from "path";
import { config } from "./config.js";

const { combine, timestamp, json, errors, printf } = winston.format;

const consoleFormat = printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  return `${timestamp} [${level}] ${message}${metaStr}`;
});

const logDir = path.resolve(config.logging.dir);

export const logger = winston.createLogger({
  level: config.logging.level,
  format: combine(
    errors({ stack: true }),
    timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" })
  ),
  transports: [
    new winston.transports.Console({
      format: combine(winston.format.colorize(), consoleFormat),
    }),
    new winston.transports.File({
      filename: path.join(logDir, "error.log"),
      level: "error",
      format: combine(json()),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join(logDir, "combined.log"),
      format: combine(json()),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
});
