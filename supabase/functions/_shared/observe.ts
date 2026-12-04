import { createAdminClient } from './guards.ts';
export function observe(operation: string, handle: (req: Request) => Promise<Response> | Response) {
  return async (req: Request) => {
    const start = Date.now();
    let status = 500;
    try {
      const response = await handle(req);
      status = response.status;
      return response;
    } finally {
      if (req.method !== 'OPTIONS' && Deno.env.get('OPERATIONAL_METRICS') === 'true') {
        const write = Promise.resolve(
          createAdminClient().rpc('product_operation', {
            op: operation,
            status_code: status,
            elapsed_ms: Date.now() - start,
          }),
        ).catch(() => {});
        (
          globalThis as typeof globalThis & { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }
        ).EdgeRuntime?.waitUntil(write);
      }
    }
  };
}
