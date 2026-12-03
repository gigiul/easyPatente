type OrderedBatch = {
  id: string;
  title: string;
  created_at?: string | null;
  batch_type?: string;
  is_random?: boolean;
};

function moduleNumber(batch: OrderedBatch): number | null {
  if (batch.is_random || (batch.batch_type && batch.batch_type !== 'module')) return null;
  const suffix = /^QB_.+_(\d+)$/.exec(batch.title)?.[1];
  const number = suffix === undefined ? NaN : Number(suffix);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
}

/** Creation timestamps are shared by imported modules; their title defines the order. */
export function sortQuizBatches<T extends OrderedBatch>(batches: readonly T[]): T[] {
  return [...batches].sort((a, b) => {
    const first = moduleNumber(a);
    const second = moduleNumber(b);
    if (first !== null && second !== null) {
      return first - second || a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
    }
    if (first !== null) return -1;
    if (second !== null) return 1;
    return (a.created_at ?? '').localeCompare(b.created_at ?? '')
      || a.title.localeCompare(b.title)
      || a.id.localeCompare(b.id);
  });
}
