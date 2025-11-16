import config from '../config.js';

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const levelNames = {
  0: 'ERROR',
  1: 'WARN',
  2: 'INFO',
  3: 'DEBUG',
};

const currentLevel = levels[config.logLevel] || levels.info;

export const logger = {
  error: (message, err) => {
    if (levels.error <= currentLevel) {
      console.error(`[${levelNames[0]}]`, message, err || '');
    }
  },
  warn: (message, err) => {
    if (levels.warn <= currentLevel) {
      console.warn(`[${levelNames[1]}]`, message, err || '');
    }
  },
  info: (message, data) => {
    if (levels.info <= currentLevel) {
      console.info(`[${levelNames[2]}]`, message, data || '');
    }
  },
  debug: (message, data) => {
    if (levels.debug <= currentLevel) {
      console.debug(`[${levelNames[3]}]`, message, data || '');
    }
  },
};
