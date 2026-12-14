export class MapMemory {
  #histories = new Map();
  mode = "map";
  async read(id) {
    return structuredClone(this.#histories.get(id) || []);
  }
  async append(id, prompt, response) {
    const previous = this.#histories.get(id) || [];
    this.#histories.set(id, [
      ...previous,
      { role: "user", content: prompt },
      { role: "assistant", content: response },
    ]);
  }
  async clear(id) {
    this.#histories.delete(id);
  }
}

// Serialize turns/clears for one ID in this server process; different IDs can run concurrently.
export class ConversationQueue {
  #pending = new Map();
  async run(id, operation) {
    const previous = this.#pending.get(id) || Promise.resolve();
    const result = previous.then(operation);
    const tail = result.then(
      () => undefined,
      () => undefined,
    );
    this.#pending.set(id, tail);
    try {
      return await result;
    } finally {
      if (this.#pending.get(id) === tail) this.#pending.delete(id);
    }
  }
}
