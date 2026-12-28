import dotenv from "dotenv";
import { app } from "./app";
import { prisma } from "./lib/prisma";

dotenv.config();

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
