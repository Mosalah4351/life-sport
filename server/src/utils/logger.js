const IS_PROD = process.env.NODE_ENV === 'production';

const PII_PATTERN = /[0-9a-fA-F]{24}/g;
const PHONE_PATTERN = /\+20\d{10}/g;

function redact(msg) {
  if (typeof msg !== 'string') msg = String(msg);
  return msg.replace(PII_PATTERN, '[REDACTED_ID]').replace(PHONE_PATTERN, '+20XXXXXXXXXX');
}

function formatArgs(args) {
  return args.map(a => {
    if (typeof a === 'string') return redact(a);
    if (a instanceof Error) return redact(a.message);
    if (typeof a === 'object' && a !== null) {
      try { return redact(JSON.stringify(a)); } catch { return '[Object]'; }
    }
    return a;
  });
}

const logger = {
  info(...args) {
    if (IS_PROD) return;
    console.log(...formatArgs(args));
  },

  warn(...args) {
    console.warn(...formatArgs(args));
  },

  error(...args) {
    console.error(...formatArgs(args));
  },

  debug(...args) {
    if (IS_PROD) return;
    console.log(...formatArgs(args));
  }
};

module.exports = logger;
