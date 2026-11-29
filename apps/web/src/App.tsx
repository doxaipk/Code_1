import { useEffect, useState, type FormEvent } from "react";
import type { Todo } from "@code1/shared";
import { api } from "./api";

export function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));

  useEffect(() => {
    api
      .list()
      .then(setTodos)
      .catch(fail)
      .finally(() => setLoading(false));
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    try {
      const todo = await api.create({ title: trimmed });
      setTodos((prev) => [...prev, todo]);
      setTitle("");
      setError(null);
    } catch (err) {
      fail(err);
    }
  }

  async function handleToggle(todo: Todo) {
    try {
      const updated = await api.update(todo.id, { done: !todo.done });
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setError(null);
    } catch (err) {
      fail(err);
    }
  }

  async function handleDelete(todo: Todo) {
    try {
      await api.remove(todo.id);
      setTodos((prev) => prev.filter((t) => t.id !== todo.id));
      setError(null);
    } catch (err) {
      fail(err);
    }
  }

  return (
    <main className="app">
      <h1>Todos</h1>
      <form className="add" onSubmit={handleAdd}>
        <input
          aria-label="New todo"
          placeholder="What needs doing?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" disabled={!title.trim()}>
          Add
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="muted">Loading…</p>
      ) : todos.length === 0 ? (
        <p className="muted">Nothing to do yet.</p>
      ) : (
        <ul className="list">
          {todos.map((todo) => (
            <li key={todo.id} className={todo.done ? "done" : undefined}>
              <label>
                <input
                  type="checkbox"
                  checked={todo.done}
                  onChange={() => handleToggle(todo)}
                />
                <span>{todo.title}</span>
              </label>
              <button
                type="button"
                className="delete"
                aria-label={`Delete ${todo.title}`}
                onClick={() => handleDelete(todo)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
