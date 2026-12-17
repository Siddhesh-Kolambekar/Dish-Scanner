// Dev helper: prints an already-expired JWT for the given user ID.
// Usage: node src/scripts/generate-expired-token.js <userId> [tokenVersion]
import "dotenv/config";
import jwt from "jsonwebtoken";

const [userId, tokenVersion = "0"] = process.argv.slice(2);

if (!userId) {
  console.error(
    "Usage: node src/scripts/generate-expired-token.js <userId> [tokenVersion]",
  );
  process.exit(1);
}

const token = jwt.sign(
  { userId, tokenVersion: Number(tokenVersion) },
  process.env.JWT_SECRET,
  { expiresIn: "-1s", algorithm: "HS256" },
);

console.log(token);
