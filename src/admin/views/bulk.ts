// Toplu işlemler için küçük yardımcı: listeyi aynı anda en çok `parallel` istekle sırayla işler.
export async function runEach<T>(items: T[], parallel: number, fn: (item: T) => Promise<void>, onProgress?: (done: number) => void) {
  let next = 0;
  let done = 0;
  let ok = 0;
  const errors: unknown[] = [];
  const worker = async () => {
    while (next < items.length) {
      const item = items[next];
      next += 1;
      try {
        await fn(item);
        ok += 1;
      } catch (err) {
        errors.push(err);
      }
      done += 1;
      onProgress?.(done);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(parallel, items.length)) }, worker));
  return { ok, errors };
}
