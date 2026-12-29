/**
 * EventBus — typed publish/subscribe with isolated listener errors.
 *
 * Event names are namespaced with ':' (e.g. 'energy:overload',
 * 'causality:event', 'narrative:act-change'). Each subscription receives an
 * opaque id; a failing listener never aborts the remaining listeners and its
 * error is recorded for inspection (tests / diagnostics).
 */

export type EventHandler<T = unknown> = (payload: T) => void;

interface Subscription {
  id: number;
  event: string;
  handler: EventHandler<unknown>;
}

export interface BusError {
  subscriptionId: number;
  event: string;
  message: string;
}

let nextId = 1;

export class EventBus {
  private subscriptions = new Map<string, Subscription[]>();
  public errors: BusError[] = [];

  on<T>(event: string, handler: EventHandler<T>): number {
    const sub: Subscription = {
      id: nextId++,
      event,
      handler: handler as EventHandler<unknown>,
    };
    const list = this.subscriptions.get(event) ?? [];
    list.push(sub);
    this.subscriptions.set(event, list);
    return sub.id;
  }

  off(id: number): void {
    for (const [event, list] of this.subscriptions) {
      const idx = list.findIndex((s) => s.id === id);
      if (idx >= 0) {
        list.splice(idx, 1);
        if (list.length === 0) this.subscriptions.delete(event);
        return;
      }
    }
  }

  emit<T>(event: string, payload: T): void {
    const list = this.subscriptions.get(event);
    if (!list) return;
    // Copy to tolerate off() inside a handler.
    for (const sub of [...list]) {
      try {
        sub.handler(payload);
      } catch (err) {
        this.errors.push({
          subscriptionId: sub.id,
          event,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  listenerCount(event: string): number {
    return this.subscriptions.get(event)?.length ?? 0;
  }

  clear(): void {
    this.subscriptions.clear();
    this.errors = [];
  }
}
