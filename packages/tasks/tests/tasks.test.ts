import { describe, expect, it } from "vitest";
import { MAX_TITLE_LENGTH, TaskStore, ValidationError } from "../src/index.js";

describe("TaskStore", () => {
  it("crea tareas pendientes con el título sin espacios sobrantes", () => {
    const store = new TaskStore();
    const task = store.create({ title: "  probar el CI  " });
    expect(task).toMatchObject({ title: "probar el CI", done: false });
    expect(store.list()).toEqual([task]);
  });

  it.each([undefined, null, "texto", {}, { title: 1 }, { title: "   " }, { title: "a".repeat(MAX_TITLE_LENGTH + 1) }])(
    "rechaza la entrada inválida %j sin guardar nada",
    (input) => {
      const store = new TaskStore();
      expect(() => store.create(input)).toThrow(ValidationError);
      expect(store.list()).toEqual([]);
    },
  );

  it("completa una tarea existente", () => {
    const store = new TaskStore();
    const { id } = store.create({ title: "a".repeat(MAX_TITLE_LENGTH) });
    expect(store.complete(id)?.done).toBe(true);
    expect(store.list()[0]?.done).toBe(true);
  });

  it("devuelve undefined si la tarea no existe", () => {
    expect(new TaskStore().complete("nada")).toBeUndefined();
  });
});
