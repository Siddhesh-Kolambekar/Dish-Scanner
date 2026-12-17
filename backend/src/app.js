import express from "express";
import cors from "cors";
import helmet from "helmet";

import authRoutes from "./routes/auth.routes.js";
import dishRoutes from "./routes/dish.routes.js";
import userRoutes from "./routes/user.routes.js";
import env from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: env.clientUrl,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json({ limit: "1mb" }));

// API routes
app.use("/api", authRoutes);
app.use("/api/dishes", dishRoutes);
app.use("/api/users", userRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "Dish Scanner API is running",
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
