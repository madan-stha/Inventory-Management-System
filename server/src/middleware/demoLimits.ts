import type { RequestHandler } from "express";
import { isDemoUser } from "@inventory/shared";
import { HttpError } from "../lib/httpError";
import { currentUser } from "./auth";

const MAX_CHANGES = 600;
const WINDOW_MS = 60 * 60 * 1000;

// In memory, and shared by all visitors: it protects the database's size.
let changes = 0;
let until = 0;

type Body = { imageUrl?: unknown; rows?: unknown; dryRun?: unknown };

/** What visitors of the public demo can't do, on top of what managers can't. */
export const demoLimits: RequestHandler = (req, res, next) => {
  if (!isDemoUser(currentUser(res)) || req.method === "GET") return next();

  const body = (req.body ?? {}) as Body;
  const rows = Array.isArray(body.rows) ? (body.rows as (Body | null)[]) : [];
  // Everyone would see the picture, whatever it is.
  if ([body, ...rows].some((item) => item?.imageUrl)) {
    throw new HttpError(403, "Image links are turned off in the demo");
  }
  if (body.dryRun === true) return next();

  const now = Date.now();
  if (now >= until) {
    changes = 0;
    until = now + WINDOW_MS;
  }
  const cost = Math.max(1, rows.length);
  if (cost > MAX_CHANGES) {
    throw new HttpError(
      429,
      `The demo can import at most ${MAX_CHANGES} products at a time`
    );
  }
  if (changes + cost > MAX_CHANGES) {
    const minutes = Math.ceil((until - now) / 60_000);
    throw new HttpError(
      429,
      `The demo has had a lot of changes. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`
    );
  }
  changes += cost;
  next();
};
