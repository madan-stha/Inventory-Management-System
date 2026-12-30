import { randomUUID } from "crypto";
import type { Response } from "express";

const MAX_STREAMS = 200;
// Proxies drop connections that are silent for longer (Next.js: 30 seconds).
const PING_MS = 20_000;
// Browsers reconnect by themselves, which checks their session again.
const MAX_AGE_MS = 5 * 60_000;

// In memory: enough while the API runs as a single instance.
const streams = new Map<Response, { tab: string }>();
const run = randomUUID();
let version = 0;

const currentId = () => `${run}:${version}`;
const send = (res: Response, event: string) =>
  res.write(`id: ${currentId()}\nevent: ${event}\ndata:\n\n`);

/**
 * Keep the response open as a stream of server-sent events. They only say
 * that something changed; pages then ask for what they show, so what a role
 * may see is decided in one place.
 *
 * Returns false if there are too many streams already.
 */
export function openStream(res: Response, tab: string, lastEventId?: string) {
  if (streams.size >= MAX_STREAMS) return false;
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "private, no-cache, no-transform",
    "X-Accel-Buffering": "no",
  });
  res.write("retry: 1000\n");
  send(res, "ready");
  // Something changed while this page was reconnecting.
  if (lastEventId && lastEventId !== currentId()) send(res, "change");

  const ping = setInterval(() => res.write(": ping\n\n"), PING_MS);
  const expiry = setTimeout(() => res.end(), MAX_AGE_MS);
  streams.set(res, { tab });
  res.on("close", () => {
    clearInterval(ping);
    clearTimeout(expiry);
    streams.delete(res);
  });
  return true;
}

/** Tell every open page, except the one that made the change. */
export function announceChange(fromTab?: string) {
  version += 1;
  for (const [res, { tab }] of streams) {
    if (!fromTab || tab !== fromTab) send(res, "change");
  }
}

/** Without this the server would wait for them when it shuts down. */
export function closeStreams() {
  for (const res of streams.keys()) res.end();
}
