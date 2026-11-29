import Fastify, { type FastifyInstance } from "fastify";
import { CreateTodoSchema, UpdateTodoSchema } from "@code1/shared";
import { TodoStore } from "./store.js";

interface ValidationError {
  issues: { path: (string | number)[]; message: string }[];
}

function formatError(error: ValidationError): string {
  return error.issues
    .map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message))
    .join("; ");
}

export function buildApp(store: TodoStore = new TodoStore()): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get("/api/health", async () => ({ status: "ok" }));

  app.get("/api/todos", async () => store.list());

  app.post("/api/todos", async (request, reply) => {
    const parsed = CreateTodoSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: formatError(parsed.error) });
    }
    return reply.code(201).send(store.create(parsed.data));
  });

  app.patch<{ Params: { id: string } }>("/api/todos/:id", async (request, reply) => {
    const parsed = UpdateTodoSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).send({ error: formatError(parsed.error) });
    }
    const updated = store.update(request.params.id, parsed.data);
    if (!updated) {
      return reply.code(404).send({ error: "todo not found" });
    }
    return updated;
  });

  app.delete<{ Params: { id: string } }>("/api/todos/:id", async (request, reply) => {
    if (!store.remove(request.params.id)) {
      return reply.code(404).send({ error: "todo not found" });
    }
    return reply.code(204).send();
  });

  return app;
}
