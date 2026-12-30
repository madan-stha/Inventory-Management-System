import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { prisma } from "./lib/prisma";
import { jsonReplacer } from "./lib/jsonReplacer";
import { requireUser } from "./middleware/auth";
import { announceChanges } from "./middleware/announceChanges";
import { demoLimits } from "./middleware/demoLimits";
import { errorHandler, notFound } from "./middleware/errorHandler";
// ROUTE IMPORTS
import authRoutes from "./routes/authRoutes";
import dashboardRoutes from "./routes/dashboardRoutes";
import liveRoutes from "./routes/liveRoutes";
import productRoutes from "./routes/productRoutes";
import purchaseOrderRoutes from "./routes/purchaseOrderRoutes";
import userRoutes from "./routes/userRoutes";
import exportRoutes from "./routes/exportRoutes";
import expenseRoutes from "./routes/expenseRoutes";
import stockRoutes from "./routes/stockRoutes";
import supplierRoutes from "./routes/supplierRoutes";

// CONFIGURATIONS
export const app = express();
app.set("json replacer", jsonReplacer);
// A file of 1,000 products is larger than the usual limit of 100 kB.
app.use("/products/import", express.json({ limit: "4mb" }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(helmet());
if (process.env.NODE_ENV !== "test") app.use(morgan("common"));
// Behind a proxy that ends HTTPS, trust its word that the request was secure.
app.set("trust proxy", 1);
// Answers depend on who is signed in, so shared caches must not keep them.
app.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-cache");
  next();
});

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
app.use("/auth", authRoutes);
// Everything below needs a signed-in user.
app.use(requireUser);
app.use(demoLimits);
app.use("/live", liveRoutes);
app.use("/users", userRoutes);
// Everything below is shown on pages that update live.
app.use(announceChanges);
app.use("/dashboard", dashboardRoutes);
app.use("/products", productRoutes);
app.use("/expenses", expenseRoutes);
app.use("/exports", exportRoutes);
app.use("/suppliers", supplierRoutes);
app.use("/purchase-orders", purchaseOrderRoutes);
app.use("/", stockRoutes); // /sales, /purchases, /stock-adjustments

// ERROR HANDLING (must come after routes)
app.use(notFound);
app.use(errorHandler);
