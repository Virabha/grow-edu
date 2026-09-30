import { getTableName } from 'drizzle-orm';

export type Capture = {
  table: string;
  op: 'select' | 'update' | 'insert' | 'delete';
  set?: Record<string, unknown>;
  values?: Record<string, unknown>[];
  where?: unknown;
};

export type Plan = Record<string, unknown[][]>;

export function columnsIn(
  node: unknown,
  found: Set<string> = new Set(),
): Set<string> {
  if (!node || typeof node !== 'object') return found;
  const candidate = node as Record<string, unknown>;
  if (typeof candidate.name === 'string' && candidate.table) {
    found.add(candidate.name);
  }
  const chunks = candidate.queryChunks;
  if (Array.isArray(chunks)) {
    for (const chunk of chunks) columnsIn(chunk, found);
  }
  if (Array.isArray(node)) {
    for (const item of node) columnsIn(item, found);
  }
  return found;
}

export class FakeTx {
  readonly calls: Capture[] = [];

  private readonly queues = new Map<string, unknown[][]>();

  constructor(plan: Plan) {
    for (const [key, value] of Object.entries(plan)) {
      this.queues.set(key, value.map((rows) => [...rows]));
    }
  }

  private take(op: string, table: string): unknown[] {
    const queue = this.queues.get(`${op}:${table}`);
    if (!queue || queue.length === 0) return [];
    return queue.shift() as unknown[];
  }

  private thenable(resolve: () => unknown[]) {
    const chain: Record<string, unknown> = {};
    const settle = () => Promise.resolve(resolve());
    chain.then = (onOk: unknown, onErr: unknown) =>
      settle().then(onOk as never, onErr as never);
    return chain;
  }

  transaction<T>(callback: (tx: FakeTx) => Promise<T> | T): Promise<T> {
    return Promise.resolve(callback(this));
  }

  execute(): Promise<unknown[]> {
    return Promise.resolve(this.take('execute', 'raw'));
  }

  select() {
    const outer = this;
    return {
      from(table: unknown) {
        const capture: Capture = {
          table: getTableName(table as never),
          op: 'select',
        };
        outer.calls.push(capture);
        const resolve = () => outer.take('select', capture.table);
        const chain = outer.thenable(resolve) as Record<string, unknown>;
        chain.where = (predicate: unknown) => {
          capture.where = predicate;
          return chain;
        };
        chain.orderBy = () => Promise.resolve(resolve());
        chain.limit = () => Promise.resolve(resolve());
        return chain as never;
      },
    } as never;
  }

  update(table: unknown) {
    const capture: Capture = {
      table: getTableName(table as never),
      op: 'update',
    };
    this.calls.push(capture);
    const resolve = () => this.take('update', capture.table);
    const chain = this.thenable(() => []) as Record<string, unknown>;
    chain.set = (values: Record<string, unknown>) => {
      capture.set = values;
      return chain;
    };
    chain.where = (predicate: unknown) => {
      capture.where = predicate;
      return chain;
    };
    chain.returning = () => Promise.resolve(resolve());
    return chain as never;
  }

  insert(table: unknown) {
    const capture: Capture = {
      table: getTableName(table as never),
      op: 'insert',
    };
    this.calls.push(capture);
    const resolve = () => this.take('insert', capture.table);
    const outer = this;
    return {
      values(values: Record<string, unknown>[]) {
        capture.values = values;
        const chain = outer.thenable(() => []) as Record<string, unknown>;
        chain.returning = () => Promise.resolve(resolve());
        chain.onConflictDoNothing = () => chain;
        chain.onConflictDoUpdate = () => chain;
        return chain as never;
      },
    } as never;
  }

  delete(table: unknown) {
    const capture: Capture = {
      table: getTableName(table as never),
      op: 'delete',
    };
    this.calls.push(capture);
    const chain = this.thenable(() => []) as Record<string, unknown>;
    chain.where = (predicate: unknown) => {
      capture.where = predicate;
      return chain;
    };
    return chain as never;
  }
}
