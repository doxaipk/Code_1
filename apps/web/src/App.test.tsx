import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import type { Todo } from "@code1/shared";
import { App } from "./App";

const existing: Todo[] = [
  { id: "1", title: "Buy milk", done: false, createdAt: "2026-01-01T00:00:00.000Z" },
  { id: "2", title: "Walk dog", done: true, createdAt: "2026-01-02T00:00:00.000Z" },
];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("App", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders todos and adds a new one", async () => {
    fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === "/api/todos" && (!init || !init.method || init.method === "GET")) {
        return json(existing);
      }
      if (url === "/api/todos" && init?.method === "POST") {
        const { title } = JSON.parse(String(init.body)) as { title: string };
        return json({ id: "3", title, done: false, createdAt: "2026-01-03T00:00:00.000Z" }, 201);
      }
      return json({ error: "unexpected" }, 500);
    });

    render(<App />);

    expect(await screen.findByText("Buy milk")).toBeInTheDocument();
    expect(screen.getByText("Walk dog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete Buy milk" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("New todo"), { target: { value: "Write tests" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByText("Write tests")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("New todo")).toHaveValue(""));

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === "POST");
    expect(post).toBeDefined();
    expect(JSON.parse(String(post![1].body))).toEqual({ title: "Write tests" });
  });
});
