const write = (level, message, error) => {
  const line = `[${new Date().toISOString()}] ${level.toUpperCase()} ${message}`;

  if (error === undefined) {
    console[level](line);
  } else {
    console[level](line, error);
  }
};

const logger = {
  info: (message) => write("info", message),
  warn: (message, error) => write("warn", message, error),
  error: (message, error) => write("error", message, error),
};

export default logger;
