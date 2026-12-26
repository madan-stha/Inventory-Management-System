import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { prisma } from "./lib/prisma";
import { jsonReplacer } from "./lib/jsonReplacer";
import { errorHandler, notFound } from "./middleware/errorHandler";
// ROUTE IMPORTS
import dashboardRoutes from "./routes/dashboardRoutes";
import productRoutes from "./routes/productRoutes";
import userRoutes from "./routes/userRoutes";
import expenseRoutes from "./routes/expenseRoutes";
import stockRoutes from "./routes/stockRoutes";
import supplierRoutes from "./routes/supplierRoutes";

// CONFIGURATIONS
dotenv.config();
const app = express();
app.set("json replacer", jsonReplacer);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(helmet());
app.use(helmet.crossOriginResourcePolicy({ policy: "cross-origin" }));
app.use(morgan("common"));
app.use(cors());

// HEALTH CHECK: used by Docker and load balancers; also verifies the DB.
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});

// ROUTES
app.use("/dashboard", dashboardRoutes);
app.use("/products", productRoutes);
app.use("/users", userRoutes);
app.use("/expenses", expenseRoutes);
app.use("/suppliers", supplierRoutes);
app.use("/", stockRoutes); // /sales, /purchases, /stock-adjustments

// ERROR HANDLING (must come after routes)
app.use(notFound);
app.use(errorHandler);

// SERVER
const port = process.env.PORT || 3001;
const server = app.listen(port, () => {
  console.info(`Server running on port ${port}`);
});

const shutdown = (signal: string) => {
  console.info(`${signal} received, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
