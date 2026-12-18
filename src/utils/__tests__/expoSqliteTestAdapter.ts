import { DatabaseSync } from "node:sqlite";

let sqlite = new DatabaseSync(":memory:");
let nextMultiSetError: Error | null = null;

export function getRawSqliteDatabase(): DatabaseSync {
  return sqlite;
}

const asyncStorageValues = new Map<string, string>();

export function failNextMultiSetWith(error: Error): void {
  nextMultiSetError = error;
}

export const asyncStorageMock = {
  async getItem(key: string): Promise<string | null> {
    return asyncStorageValues.get(key) ?? null;
  },
  async setItem(key: string, value: string): Promise<void> {
    asyncStorageValues.set(key, value);
  },
  async removeItem(key: string): Promise<void> {
    asyncStorageValues.delete(key);
  },
  async multiGet(keys: string[]): Promise<[string, string | null][]> {
    return keys.map((key) => [key, asyncStorageValues.get(key) ?? null]);
  },
  async multiSet(entries: [string, string][]): Promise<void> {
    if (nextMultiSetError) {
      const error = nextMultiSetError;
      nextMultiSetError = null;
      throw error;
    }
    for (const [key, value] of entries) asyncStorageValues.set(key, value);
  },
  async multiRemove(keys: string[]): Promise<void> {
    for (const key of keys) asyncStorageValues.delete(key);
  },
};

export const expoSqliteMock = {
  async openDatabaseAsync() {
    return {
      async execAsync(source: string): Promise<void> {
        sqlite.exec(source);
      },
      async runAsync(source: string, ...params: unknown[]) {
        const result = sqlite.prepare(source).run(...(params as never[]));
        return {
          changes: Number(result.changes),
          lastInsertRowId: Number(result.lastInsertRowid),
        };
      },
      async getFirstAsync<T>(source: string, ...params: unknown[]): Promise<T | null> {
        return (sqlite.prepare(source).get(...(params as never[])) as T | undefined) ?? null;
      },
      async getAllAsync<T>(source: string, ...params: unknown[]): Promise<T[]> {
        return sqlite.prepare(source).all(...(params as never[])) as T[];
      },
      async withTransactionAsync(task: () => Promise<void>): Promise<void> {
        sqlite.exec("BEGIN");
        try {
          await task();
          sqlite.exec("COMMIT");
        } catch (error) {
          try {
            sqlite.exec("ROLLBACK");
          } catch {
            // Preserve the original transaction error.
          }
          throw error;
        }
      },
    };
  },
};
