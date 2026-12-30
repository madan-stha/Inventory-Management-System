import { DEMO_USER_ID, type User } from "@inventory/shared";
import { isDemoOn } from "../lib/demo";
import { announceChange } from "../lib/liveUpdates";
import { HttpError } from "../lib/httpError";
import { prisma } from "../lib/prisma";
import { LOAD_TIMEOUT_MS, loadSampleData } from "../sampleData/load";
import { createSession, publicUser } from "./authService";

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Load fresh sample data if that hasn't happened yet today. Runs when the API
 * starts and when someone opens the demo, rather than on a timer: a free
 * server sleeps while nobody visits.
 */
export async function refreshDemoData() {
  if (!isDemoOn()) return;
  const day = today();
  if (await prisma.demoResets.findUnique({ where: { day } })) return;

  const isLoaded = await prisma.$transaction(
    async (tx) => {
      // A second request waits here until the first has finished, then finds
      // the day taken.
      const { count } = await tx.demoResets.createMany({
        data: { day },
        skipDuplicates: true,
      });
      if (count === 0) return false;
      await tx.demoResets.deleteMany({ where: { day: { not: day } } });
      await loadSampleData(tx);
      console.info(`Loaded fresh sample data for the demo (${day}).`);
      return true;
    },
    { timeout: LOAD_TIMEOUT_MS }
  );
  if (isLoaded) announceChange();
}

/** Sign a visitor in to the account that everyone in the demo shares. */
export async function logInToDemo(): Promise<{ token: string; user: User }> {
  if (!isDemoOn()) throw new HttpError(404, "The demo is turned off");
  // Yesterday's data is better than no demo.
  await refreshDemoData().catch((error) => {
    console.error("Could not refresh the demo data:", error);
  });

  // No password, so this is the only way in. Managers can't see the users.
  const access = {
    role: "MANAGER",
    isActive: true,
    passwordHash: null,
  } as const;
  const user = await prisma.users.upsert({
    where: { userId: DEMO_USER_ID },
    create: {
      userId: DEMO_USER_ID,
      name: "Demo visitor",
      email: "demo@rootstock.example",
      ...access,
    },
    update: access,
    select: publicUser,
  });
  return { token: await createSession(user.userId), user };
}
