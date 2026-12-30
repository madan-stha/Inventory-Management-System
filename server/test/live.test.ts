import type { AddressInfo } from "net";
import type { Server } from "http";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { TAB_HEADER } from "@inventory/shared";
import { app } from "../src/app";
import { closeStreams } from "../src/lib/liveUpdates";
import {
  addUser,
  anonymous,
  api,
  createProduct,
  PASSWORD,
  signIn,
} from "./helpers";

let server: Server;
let url: string;
let cookie: string;

beforeEach(async () => {
  server = app.listen(0);
  url = `http://localhost:${(server.address() as AddressInfo).port}`;
  const { email } = await addUser("STAFF");
  const res = await fetch(`${url}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  cookie = res.headers.get("set-cookie")!.split(";")[0];
});
afterEach(async () => {
  const closed = new Promise((resolve) => server.close(resolve));
  closeStreams();
  await closed; // hangs if a stream is left open
});

/** Open the stream and collect the names of its events. */
async function listen(tab: string, lastEventId?: string) {
  const res = await fetch(`${url}/live?tab=${tab}`, {
    headers: {
      cookie,
      ...(lastEventId && { "Last-Event-ID": lastEventId }),
    },
  });
  expect(res.status).toBe(200);
  let text = "";
  const done = (async () => {
    const decoder = new TextDecoder();
    for await (const chunk of res.body!) text += decoder.decode(chunk);
  })();
  const events = () => [...text.matchAll(/^event: (.*)$/gm)].map((m) => m[1]);
  await expect.poll(events).toContain("ready");
  return {
    type: res.headers.get("content-type"),
    events,
    lastId: () => [...text.matchAll(/^id: (.*)$/gm)].pop()![1],
    text: () => text,
    done,
  };
}

const sell = (productId: string, tab?: string) => {
  const request = api.post("/sales").send({ productId, quantity: 1 });
  return tab ? request.set(TAB_HEADER, tab) : request;
};

describe("live updates", () => {
  it("tells other tabs about a change, but not what changed", async () => {
    const { productId } = await createProduct();
    const mine = await listen("mine");
    const other = await listen("other");
    expect(other.type).toMatch(/^text\/event-stream/);

    await sell(productId, "mine").expect(201);
    await expect.poll(other.events).toEqual(["ready", "change"]);
    expect(mine.events()).toEqual(["ready"]);
    expect(other.text()).not.toContain(productId);
  });

  it("stays quiet when nothing changed", async () => {
    const { productId } = await createProduct();
    const { events } = await listen("other");
    await api.get("/products").expect(200);
    await api.post("/sales").send({ productId, quantity: 999 }).expect(409);
    await api
      .post("/products/import")
      .send({
        dryRun: true,
        rows: [{ name: "Moss", price: "1", stockQuantity: "1" }],
      })
      .expect(200);
    const admin = await signIn((await addUser("ADMIN")).email);
    await admin.get("/users").expect(200);

    // Only this one arrives.
    await sell(productId).expect(201);
    await expect.poll(events).toContain("change");
    expect(events()).toEqual(["ready", "change"]);
  });

  it("catches up on what was missed while reconnecting", async () => {
    const { productId } = await createProduct();
    const first = await listen("a");
    const id = first.lastId();
    expect((await listen("b", id)).events()).toEqual(["ready"]);

    await sell(productId).expect(201);
    const late = await listen("c", id);
    await expect.poll(late.events).toEqual(["ready", "change"]);
  });

  it("needs a signed-in user", async () => {
    await anonymous.get("/live?tab=a").expect(401);
  });

  it("ends the streams when the server shuts down", async () => {
    const { done } = await listen("a");
    closeStreams();
    await done;
  });
});
