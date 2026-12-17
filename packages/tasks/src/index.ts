import { randomUUID } from "node:crypto";

export interface Task {
  id: string;
  title: string;
  done: boolean;
}

export class ValidationError extends Error {}

export const MAX_TITLE_LENGTH = 120;

/** Almacén en memoria: los datos se pierden al reiniciar el proceso. */
export class TaskStore {
  readonly #tasks = new Map<string, Task>();

  list(): Task[] {
    return [...this.#tasks.values()];
  }

  create(input: unknown): Task {
    const task: Task = { id: randomUUID(), title: parseTitle(input), done: false };
    this.#tasks.set(task.id, task);
    return task;
  }

  complete(id: string): Task | undefined {
    const task = this.#tasks.get(id);
    if (!task) return undefined;
    const completed = { ...task, done: true };
    this.#tasks.set(id, completed);
    return completed;
  }
}

function parseTitle(input: unknown): string {
  const title = typeof input === "object" && input !== null && "title" in input ? input.title : undefined;
  if (typeof title !== "string" || title.trim() === "") {
    throw new ValidationError("title es obligatorio y debe ser un texto no vacío");
  }
  const trimmed = title.trim();
  if (trimmed.length > MAX_TITLE_LENGTH) {
    throw new ValidationError(`title admite como máximo ${MAX_TITLE_LENGTH} caracteres`);
  }
  return trimmed;
}
