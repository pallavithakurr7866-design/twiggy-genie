'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

interface Approval {
  id: string;
  restaurant: string;
  items: { name: string; quantity: number; line_total: number }[];
  total: number;
  delivery_address: string;
}

/** Orders a connected assistant asked for. Nothing is placed until the person decides here. */
export function ApprovalsPanel({ onPlaced }: { onPlaced: () => Promise<void> }) {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const data = await api<{ approvals: Approval[] }>('/api/approvals').catch(() => null);
    if (data) setApprovals(data.approvals);
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  if (approvals.length === 0 && !error) return null;

  const decide = async (id: string, decision: 'approve' | 'reject') => {
    setBusy(true);
    setError('');
    try {
      await api('/api/approvals', { id, decision });
      if (decision === 'approve') await onPlaced();
    } catch (failure) {
      setError((failure as Error).message);
    }
    await load();
    setBusy(false);
  };

  return (
    <section className="border-b-2 border-ink bg-haldi p-4 sm:p-5" aria-label="Approvals">
      <h2 className="font-display text-xl font-extrabold text-ink">Waiting for your yes</h2>
      <p className="text-xs font-semibold text-ink">Asked for by your connected assistant.</p>
      <ul className="mt-3 space-y-3">
        {approvals.map((approval) => (
          <li
            key={approval.id}
            className="rounded-2xl border-2 border-ink bg-alabaster p-4 text-sm"
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-display text-base font-extrabold">{approval.restaurant}</p>
              <span className="font-display text-lg font-extrabold tabular-nums">
                ₹{approval.total}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-ink-muted">
              {approval.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')} · to{' '}
              {approval.delivery_address}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-ink flex-1"
                disabled={busy}
                onClick={() => decide(approval.id, 'approve')}
              >
                Approve order
              </button>
              <button
                type="button"
                className="btn-outline-ink"
                disabled={busy}
                onClick={() => decide(approval.id, 'reject')}
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-3 text-sm font-bold text-mirch-deep">
          {error}
        </p>
      )}
    </section>
  );
}
