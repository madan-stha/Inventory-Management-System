import { afterEach, describe, expect, it, vi } from "vitest";
import type { ManagedUser } from "@inventory/shared";
import { prisma } from "../src/lib/prisma";
import { ensureAdmin } from "../src/services/userService";
import {
  addUser,
  anonymous,
  api,
  createProduct,
  PASSWORD,
  signIn,
} from "./helpers";

describe("signing in", () => {
  it("returns the user and sets a cookie scripts can't read", async () => {
    await addUser("STAFF", { email: "sam@example.com" });
    const res = await anonymous
      .post("/auth/login")
      .send({ email: " Sam@Example.com ", password: PASSWORD })
      .expect(200);

    expect(res.body).toMatchObject({ email: "sam@example.com", role: "STAFF" });
    expect(res.body).not.toHaveProperty("passwordHash");
    const [cookie] = res.headers["set-cookie"];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).not.toMatch(/Secure/);

    // The database holds a hash, not the token itself.
    const token = cookie.split(";")[0].split("=")[1];
    const sessions = await prisma.sessions.findMany();
    expect(sessions.map((s) => s.tokenHash)).not.toContain(token);
  });

  it("marks the cookie Secure over HTTPS", async () => {
    const { email } = await addUser("STAFF");
    const res = await anonymous
      .post("/auth/login")
      .set("X-Forwarded-Proto", "https")
      .send({ email, password: PASSWORD })
      .expect(200);
    expect(res.headers["set-cookie"][0]).toMatch(/Secure/);
  });

  it("gives the same answer whatever was wrong", async () => {
    const { email } = await addUser("STAFF");
    const inactive = await addUser("STAFF");
    await prisma.users.update({
      where: { userId: inactive.userId },
      data: { isActive: false },
    });
    const noPassword = await addUser("STAFF");
    await prisma.users.update({
      where: { userId: noPassword.userId },
      data: { passwordHash: null },
    });

    for (const body of [
      { email, password: "wrong" },
      { email: "nobody@example.com", password: PASSWORD },
      { email: inactive.email, password: PASSWORD },
      { email: noPassword.email, password: PASSWORD },
    ]) {
      const res = await anonymous.post("/auth/login").send(body).expect(401);
      expect(res.body.message).toBe("Wrong email or password");
    }
  });

  it("stops after 10 wrong passwords, even sent together", async () => {
    const { email } = await addUser("STAFF");
    const attempts = await Promise.all(
      Array.from({ length: 12 }, () =>
        anonymous.post("/auth/login").send({ email, password: "wrong" })
      )
    );
    const statuses = attempts.map((res) => res.status).sort();
    expect(statuses.filter((status) => status === 401)).toHaveLength(10);
    expect(statuses.filter((status) => status === 429)).toHaveLength(2);
    await anonymous
      .post("/auth/login")
      .send({ email, password: PASSWORD })
      .expect(429);
  });
});

describe("sessions", () => {
  it("are needed for everything except the health check", async () => {
    await anonymous.get("/health").expect(200);
    for (const path of [
      "/auth/me",
      "/dashboard",
      "/products",
      "/expenses",
      "/suppliers",
      "/users",
    ]) {
      await anonymous.get(path).expect(401);
    }
    await anonymous.post("/sales").send({}).expect(401);
    await anonymous
      .get("/products")
      .set("Cookie", "rootstock_session=made-up")
      .expect(401);
  });

  it("end when the user signs out", async () => {
    const cookie = (
      await anonymous
        .post("/auth/login")
        .send({ email: (await addUser("STAFF")).email, password: PASSWORD })
    ).headers["set-cookie"][0].split(";")[0];
    await anonymous.get("/auth/me").set("Cookie", cookie).expect(200);
    await anonymous.post("/auth/logout").set("Cookie", cookie).expect(204);
    // A copy of the cookie is worthless too.
    await anonymous.get("/auth/me").set("Cookie", cookie).expect(401);
  });

  it("expire", async () => {
    await prisma.sessions.updateMany({ data: { expiresAt: new Date(0) } });
    await api.get("/auth/me").expect(401);
  });
});

describe("changing your password", () => {
  it("needs the current one and signs out other browsers", async () => {
    const { email } = await addUser("STAFF");
    const here = await signIn(email);
    const elsewhere = await signIn(email);

    const wrong = await here
      .post("/auth/password")
      .send({ currentPassword: "wrong", newPassword: "a new password" })
      .expect(400);
    expect(wrong.body.details.fieldErrors).toHaveProperty("currentPassword");
    await here
      .post("/auth/password")
      .send({ currentPassword: PASSWORD, newPassword: "short" })
      .expect(400);

    await here
      .post("/auth/password")
      .send({ currentPassword: PASSWORD, newPassword: "a new password" })
      .expect(204);
    await here.get("/auth/me").expect(200);
    await elsewhere.get("/auth/me").expect(401);
    await signIn(email, "a new password");
  });
});

describe("roles", () => {
  it("let staff record stock changes but not manage products", async () => {
    const { productId } = await createProduct();
    const user = await addUser("STAFF");
    const staff = await signIn(user.email);

    await staff.get("/products").expect(200);
    const sale = await staff
      .post("/sales")
      .send({ productId, quantity: 1 })
      .expect(201);
    // The history says who did it.
    expect(sale.body.movement.performedBy).toEqual({
      userId: user.userId,
      name: "Test STAFF",
    });
    await staff
      .post("/purchases")
      .send({ productId, quantity: 1, unitCost: 1 })
      .expect(201);

    const product = `/products/${productId}`;
    await staff
      .post("/products")
      .send({ name: "Moss", price: 1, stockQuantity: 1 })
      .expect(403);
    await staff.patch(product).send({ price: 1 }).expect(403);
    await staff.delete(product).expect(403);
    await staff.post(`${product}/restore`).expect(403);
  });

  it("let only admins see and manage users", async () => {
    const { userId } = await addUser("STAFF");
    await api.get("/users").expect(403);
    await api.post("/users").send({}).expect(403);
    await api.patch(`/users/${userId}`).send({ role: "ADMIN" }).expect(403);
  });
});

describe("managing users", () => {
  it("adds an account that can sign in", async () => {
    const admin = await signIn((await addUser("ADMIN")).email);
    const body = {
      name: "Nia",
      email: "Nia@example.com",
      role: "MANAGER",
      password: "welcome-nia",
    };
    const created = await admin.post("/users").send(body).expect(201);
    expect(created.body).toMatchObject({
      email: "nia@example.com",
      hasPassword: true,
    });
    await signIn("nia@example.com", "welcome-nia");

    const again = await admin.post("/users").send(body).expect(409);
    expect(again.body.details.fieldErrors).toHaveProperty("email");

    const list = await admin.get("/users").expect(200);
    expect(list.body.map((u: ManagedUser) => u.name)).toContain("Nia");
    expect(JSON.stringify(list.body)).not.toContain("passwordHash");
  });

  it("applies a role change at once, and deactivating ends sessions", async () => {
    const admin = await signIn((await addUser("ADMIN")).email);
    const { userId, email } = await addUser("MANAGER");
    const user = await signIn(email);
    const product = { name: "Moss", price: 1, stockQuantity: 0 };
    await user.post("/products").send(product).expect(201);

    await admin.patch(`/users/${userId}`).send({ role: "STAFF" }).expect(200);
    await user.post("/products").send(product).expect(403);

    await admin.patch(`/users/${userId}`).send({ isActive: false }).expect(200);
    await user.get("/products").expect(401);
    await anonymous
      .post("/auth/login")
      .send({ email, password: PASSWORD })
      .expect(401);
  });

  it("signs the user out when an admin sets their password", async () => {
    const admin = await signIn((await addUser("ADMIN")).email);
    const { userId, email } = await addUser("STAFF");
    const user = await signIn(email);
    await admin
      .patch(`/users/${userId}`)
      .send({ password: "set-by-admin" })
      .expect(200);
    await user.get("/auth/me").expect(401);
    await signIn(email, "set-by-admin");
  });

  it("doesn't let admins remove their own access", async () => {
    const { userId, email } = await addUser("ADMIN");
    const admin = await signIn(email);
    await admin.patch(`/users/${userId}`).send({ role: "STAFF" }).expect(409);
    await admin.patch(`/users/${userId}`).send({ isActive: false }).expect(409);
    await admin.patch(`/users/${userId}`).send({ name: "Me" }).expect(200);
    await admin.patch("/users/missing").send({ name: "Me" }).expect(404);
  });
});

describe("the first admin", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("is created from the settings, once", async () => {
    vi.spyOn(console, "info").mockReturnValue();
    vi.stubEnv("ADMIN_EMAIL", "Boss@example.com");
    vi.stubEnv("ADMIN_PASSWORD", "first-password");
    await ensureAdmin();
    const admin = await signIn("boss@example.com", "first-password");
    await admin.get("/users").expect(200);

    // A restart with another password must not change the account.
    vi.stubEnv("ADMIN_PASSWORD", "second-password");
    await ensureAdmin();
    await signIn("boss@example.com", "first-password");
  });

  it("is not created without them", async () => {
    vi.spyOn(console, "warn").mockReturnValue();
    vi.stubEnv("ADMIN_EMAIL", "");
    await ensureAdmin();
    expect(await prisma.users.count({ where: { role: "ADMIN" } })).toBe(0);
  });
});
