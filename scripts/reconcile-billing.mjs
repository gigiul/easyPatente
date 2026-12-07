// Run from a trusted host with the intended environment explicitly configured.
const { BILLING_RECONCILE_URL: url, BILLING_RECONCILE_SECRET: secret } = process.env;
if (!url || !secret) throw Error('Missing billing reconciliation URL or secret');
let after = null,
  total = 0;
do {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify({ after }),
  });
  if (!res.ok) throw Error('Reconciliation failed: HTTP ' + res.status);
  const page = await res.json();
  after = page.next;
  total += page.count;
} while (after);
console.info('Reconciled orders:', total);
