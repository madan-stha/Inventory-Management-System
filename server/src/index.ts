import type { Server } from "http";
import dotenv from "dotenv";
import { app } from "./app";
import { closeStreams } from "./lib/liveUpdates";
import { prisma } from "./lib/prisma";
import { refreshDemoData } from "./services/demoService";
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
  // After listening: it takes a moment, and visitors can already sign in.
  await refreshDemoData().catch((error) => {
    console.error("Could not refresh the demo data:", error);
  });
}
void start();

const shutdown = async (signal: string) => {
  console.info(`${signal} received, shutting down`);
  if (server) {
    const closed = new Promise((resolve) => server!.close(resolve));
    closeStreams();
    await closed;
  }
  await prisma.$disconnect();
  process.exit(0);
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
