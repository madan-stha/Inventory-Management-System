import type { TestProject } from "vitest/node";
import { migrateTestDatabase, testDatabaseUrl } from "./database";

export default function setup(project: TestProject) {
  const databaseUrl = testDatabaseUrl();
  migrateTestDatabase(databaseUrl);
  project.provide("databaseUrl", databaseUrl);
}

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
