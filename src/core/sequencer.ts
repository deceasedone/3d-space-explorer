/** Runs async tasks one after another. A task requested while another runs waits its turn; nothing is dropped. */
export class Sequencer {
  private tail: Promise<unknown> = Promise.resolve();
  private pending = 0;

  get busy(): boolean {
    return this.pending > 0;
  }

  run<T>(task: () => Promise<T>): Promise<T> {
    this.pending++;
    const wrapped = async () => {
      try { return await task(); } finally { this.pending--; }
    };
    const result = this.tail.then(wrapped, wrapped);
    this.tail = result.catch(() => undefined);
    return result;
  }
}
