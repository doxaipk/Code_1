import type { CreateTodo, Todo, UpdateTodo } from "@code1/shared";

const BASE = "/api/todos";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body.error === "string") message = body.error;
    } catch {
      // non-JSON error body; keep default message
    }
    throw new Error(message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  list: () => request<Todo[]>(BASE),
  create: (input: CreateTodo) =>
    request<Todo>(BASE, { method: "POST", body: JSON.stringify(input) }),
  update: (id: string, patch: UpdateTodo) =>
    request<Todo>(`${BASE}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  remove: (id: string) =>
    request<void>(`${BASE}/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
