import { randomUUID } from "node:crypto";
import type { CreateTodo, Todo, UpdateTodo } from "@code1/shared";

export class TodoStore {
  private todos = new Map<string, Todo>();

  list(): Todo[] {
    return [...this.todos.values()];
  }

  get(id: string): Todo | undefined {
    return this.todos.get(id);
  }

  create(input: CreateTodo): Todo {
    const todo: Todo = {
      id: randomUUID(),
      title: input.title,
      done: false,
      createdAt: new Date().toISOString(),
    };
    this.todos.set(todo.id, todo);
    return todo;
  }

  update(id: string, patch: UpdateTodo): Todo | undefined {
    const existing = this.todos.get(id);
    if (!existing) return undefined;
    const updated: Todo = { ...existing, ...patch };
    this.todos.set(id, updated);
    return updated;
  }

  remove(id: string): boolean {
    return this.todos.delete(id);
  }
}
