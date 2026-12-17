import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { TaskStore, type Task } from "@node-monorepo/tasks";

let server: Server;
let base: string;

async function start(store?: TaskStore): Promise<void> {
  server = createApp(store);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

async function stop(): Promise<void> {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}

const post = (path: string, body?: string) => fetch(base + path, { method: "POST", body });

beforeEach(() => start());
afterEach(stop);

describe("API HTTP", () => {
  it("GET /health responde ok", async () => {
    const res = await fetch(`${base}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("crea, completa y lista una tarea", async () => {
    const created = await post("/tasks", JSON.stringify({ title: "piloto" }));
    expect(created.status).toBe(201);
    const task = (await created.json()) as Task;

    const completed = await post(`/tasks/${task.id}/complete`);
    expect(completed.status).toBe(200);

    const list = await fetch(`${base}/tasks?orden=x`);
    expect(await list.json()).toEqual([{ ...task, done: true }]);
  });

  it.each([
    ["JSON mal formado", "{", 400],
    ["título ausente", "{}", 400],
    ["cuerpo demasiado grande", JSON.stringify({ title: "a".repeat(20_000) }), 413],
  ])("rechaza %s", async (_caso, body, status) => {
    const res = await post("/tasks", body);
    expect(res.status).toBe(status);
    expect(await res.json()).toHaveProperty("error");
  });

  it("responde 404 en rutas y tareas inexistentes", async () => {
    expect((await fetch(`${base}/nada`)).status).toBe(404);
    expect((await post("/tasks/nada/complete")).status).toBe(404);
  });

  it("responde 405 e indica los métodos permitidos", async () => {
    const res = await fetch(`${base}/tasks`, { method: "DELETE" });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET, POST");
  });

  it("no filtra el detalle de los errores internos", async () => {
    await stop();
    const store = new TaskStore();
    store.list = () => {
      throw new Error("detalle privado");
    };
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await start(store);

    const res = await fetch(`${base}/tasks`);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "error interno" });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });
});
