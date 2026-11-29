import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { Todo } from "@code1/shared";
import { buildApp } from "./app.js";

let app: FastifyInstance;

beforeEach(async () => {
  app = buildApp();
  await app.ready();
});

afterEach(async () => {
  await app.close();
});

async function createTodo(title: string): Promise<Todo> {
  const res = await app.inject({ method: "POST", url: "/api/todos", payload: { title } });
  expect(res.statusCode).toBe(201);
  return res.json<Todo>();
}

describe("api", () => {
  it("GET /api/health", async () => {
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
  });

  it("creates and lists todos", async () => {
    const todo = await createTodo("  buy milk  ");
    expect(todo).toMatchObject({ title: "buy milk", done: false });
    expect(typeof todo.id).toBe("string");
    expect(typeof todo.createdAt).toBe("string");

    const res = await app.inject({ method: "GET", url: "/api/todos" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([todo]);
  });

  it("rejects invalid create payloads with 400", async () => {
    for (const payload of [{}, { title: "" }, { title: "   " }, { title: 42 }]) {
      const res = await app.inject({ method: "POST", url: "/api/todos", payload });
      expect(res.statusCode).toBe(400);
      expect(typeof res.json().error).toBe("string");
    }
  });

  it("updates a todo", async () => {
    const todo = await createTodo("write tests");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/todos/${todo.id}`,
      payload: { done: true },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ...todo, done: true });
  });

  it("rejects invalid update payloads with 400", async () => {
    const todo = await createTodo("x");
    const res = await app.inject({
      method: "PATCH",
      url: `/api/todos/${todo.id}`,
      payload: { done: "yes" },
    });
    expect(res.statusCode).toBe(400);
    expect(typeof res.json().error).toBe("string");
  });

  it("returns 404 when updating a missing todo", async () => {
    const res = await app.inject({
      method: "PATCH",
      url: "/api/todos/missing",
      payload: { done: true },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: "todo not found" });
  });

  it("deletes a todo", async () => {
    const todo = await createTodo("delete me");
    const res = await app.inject({ method: "DELETE", url: `/api/todos/${todo.id}` });
    expect(res.statusCode).toBe(204);
    expect(res.body).toBe("");

    const list = await app.inject({ method: "GET", url: "/api/todos" });
    expect(list.json()).toEqual([]);
  });

  it("returns 404 when deleting a missing todo", async () => {
    const res = await app.inject({ method: "DELETE", url: "/api/todos/missing" });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: "todo not found" });
  });
});
