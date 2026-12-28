import type { Server } from "http";
import dotenv from "dotenv";
import { app } from "./app";
import { prisma } from "./lib/prisma";
import { ensureAdmin } from "./services/userService";

dotenv.config();

let server: Server | undefined;

async function start() {
  // Not fatal: the API still starts, and /health reports a database problem.
  await ensureAdmin().catch((error) => {
    console.error("Could not create the first admin:", error);
  });
  const port = process.env.PORT || 3001;
  server = app.listen(port, () => {
    console.info(`Server running on port ${port}`);
  });
}
void start();

const shutdown = async (signal: string) => {
  console.info(`${signal} received, shutting down`);
  if (server) await new Promise((resolve) => server!.close(resolve));
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
