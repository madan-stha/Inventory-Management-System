import type { RequestHandler } from "express";
import { TAB_HEADER } from "@inventory/shared";
import { announceChange } from "../lib/liveUpdates";

/** After a request that changed something, tell the other open pages. */
export const announceChanges: RequestHandler = (req, res, next) => {
  const onlyChecks = (req.body as { dryRun?: unknown } | undefined)?.dryRun;
  if (req.method !== "GET" && onlyChecks !== true) {
    res.on("finish", () => {
      if (res.statusCode < 400) announceChange(req.get(TAB_HEADER));
    });
  }
  next();
};
