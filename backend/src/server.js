import env from "./config/env.js";
import app from "./app.js";
import connectDB from "./config/db.js";
import logger from "./utils/logger.js";

const startServer = async () => {
  await connectDB();

  app.listen(env.port, () => {
    logger.info(`Dish Scanner API is listening on port ${env.port}`);
  });
};

startServer();
