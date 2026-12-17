import "dotenv/config";

const REQUIRED_VARS = [
  "MONGODB_URI",
  "JWT_SECRET",
  "FIREBASE_DATABASE_URL",
  "FIREBASE_SERVICE_ACCOUNT",
  "DISH_ENCRYPTION_KEY",
  "QR_TOKEN_ENCRYPTION_KEY",
];

const KEY_LENGTH_BYTES = 32;

const isValidAesKey = (value) => {
  const decoded = Buffer.from(value, "base64");
  return (
    decoded.length === KEY_LENGTH_BYTES && decoded.toString("base64") === value
  );
};

const validateEnv = (source) => {
  const problems = REQUIRED_VARS.filter((name) => !source[name]?.trim()).map(
    (name) => `${name} is missing`,
  );

  if (source.NODE_ENV === "production" && !source.CLIENT_URL) {
    problems.push("CLIENT_URL is required when NODE_ENV=production");
  }

  for (const name of ["DISH_ENCRYPTION_KEY", "QR_TOKEN_ENCRYPTION_KEY"]) {
    if (source[name] && !isValidAesKey(source[name])) {
      problems.push(`${name} must be a valid 32-byte Base64 key`);
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n - ${problems.join("\n - ")}`,
    );
  }
};

validateEnv(process.env);

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  dishEncryptionKey: process.env.DISH_ENCRYPTION_KEY,
  qrTokenEncryptionKey: process.env.QR_TOKEN_ENCRYPTION_KEY,
});

export default env;
