/**
 * LayerLoop: the engine of the web app, which calls Python in a Web Worker.
 *
 * Each call sends a message to the worker and returns a promise that settles when the worker
 * answers. The worker runs one call at a time, in the order they were sent.
 */

import type { Reply, Request } from "./protocol";
import type { CallName, Calls, Engine, Versions } from "./types";

/** The part of Worker the engine uses, so tests can pass a fake one. */
export interface WorkerLike {
  postMessage(message: Request): void;
  onmessage: ((event: MessageEvent<Reply>) => void) | null;
}

interface Pending {
  resolve: (value: string) => void;
  reject: (error: Error) => void;
}

/** The engine of the web app: Python in a Web Worker. */
export class BrowserEngine implements Engine {
  readonly kind = "browser";
  readonly ready: Promise<Versions>;
  private nextId = 1;
  private pending = new Map<number, Pending>();

  constructor(private worker: WorkerLike) {
    this.ready = new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data.kind === "ready") resolve(data.versions);
        else if (data.kind === "failed") reject(new Error(data.message));
        else this.settle(data);
      };
    });
  }

  async call<K extends CallName>(
    name: K,
    ...args: Calls[K][0]
  ): Promise<Calls[K][1]> {
    const id = this.nextId++;
    const text = await new Promise<string>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ id, call: name, args: JSON.stringify(args) });
    });
    return JSON.parse(text) as Calls[K][1];
  }

  private settle(reply: Extract<Reply, { id: number }>) {
    const waiting = this.pending.get(reply.id);
    if (!waiting) return;
    this.pending.delete(reply.id);
    if (reply.kind === "error") waiting.reject(new Error(reply.message));
    else waiting.resolve(reply.value);
  }
}

/** Starts Python in a Web Worker, and the engine that talks to it. */
export const startBrowserEngine = (): Engine =>
  new BrowserEngine(
    new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
  );
