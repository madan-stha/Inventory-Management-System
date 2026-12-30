import { Router } from "express";
import { HttpError } from "../lib/httpError";
import { openStream } from "../lib/liveUpdates";

const router = Router();

router.get("/", (req, res) => {
  if (!openStream(res, String(req.query.tab), req.get("Last-Event-ID"))) {
    throw new HttpError(503, "Too many live connections");
  }
});

export default router;
