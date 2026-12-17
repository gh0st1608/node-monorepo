import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { TaskStore, ValidationError } from "@node-monorepo/tasks";

const MAX_BODY_BYTES = 10 * 1024;

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function createApp(store = new TaskStore()): Server {
  return createServer((req, res) => {
    route(req, res, store).catch((error: unknown) => {
      if (error instanceof HttpError) return send(res, error.status, { error: error.message });
      if (error instanceof ValidationError) return send(res, 400, { error: error.message });
      console.error(error);
      send(res, 500, { error: "error interno" });
    });
  });
}

async function route(req: IncomingMessage, res: ServerResponse, store: TaskStore): Promise<void> {
  const path = (req.url ?? "/").split("?")[0] ?? "/";

  if (path === "/health") {
    allow(req, res, "GET");
    return send(res, 200, { status: "ok" });
  }
  if (path === "/tasks") {
    allow(req, res, "GET", "POST");
    if (req.method === "GET") return send(res, 200, store.list());
    return send(res, 201, store.create(await readJson(req)));
  }
  const id = /^\/tasks\/([^/]+)\/complete$/.exec(path)?.[1];
  if (id) {
    allow(req, res, "POST");
    const task = store.complete(id);
    if (!task) throw new HttpError(404, "la tarea no existe");
    return send(res, 200, task);
  }
  throw new HttpError(404, "ruta no encontrada");
}

function allow(req: IncomingMessage, res: ServerResponse, ...methods: string[]): void {
  if (methods.includes(req.method ?? "")) return;
  res.setHeader("allow", methods.join(", "));
  throw new HttpError(405, "método no permitido");
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  // Se lee el cuerpo entero aunque se pase del límite, sin guardarlo, para poder responder 413.
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) chunks.push(chunk);
  }
  if (size > MAX_BODY_BYTES) throw new HttpError(413, "cuerpo demasiado grande");
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "el cuerpo no es JSON válido");
  }
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}
