'use client';

import { useState } from 'react';
import { api } from './api';

export function AssistantConnect() {
  const [token, setToken] = useState('');
  const [note, setNote] = useState('');

  const connect = async () => {
    setNote('');
    try {
      setToken((await api<{ token: string }>('/api/assistant', {})).token);
    } catch (failure) {
      setNote((failure as Error).message);
    }
  };

  const disconnect = async () => {
    try {
      await api('/api/assistant', undefined, 'DELETE');
      setToken('');
      setNote('Disconnected. The old token no longer works.');
    } catch (failure) {
      setNote((failure as Error).message);
    }
  };

  return (
    <div className="mt-5 border-t-2 border-ink/18 pt-4">
      <h3 className="font-display text-lg font-extrabold text-ink">Your own assistant</h3>
      <p className="mt-1 text-xs font-medium text-ink-muted">
        Connect Claude, Cursor or any MCP app. It can search and fill your cart; every order waits
        for your approval here.
      </p>
      {token && (
        <div className="mt-3 space-y-2 rounded-2xl border-2 border-ink bg-stone p-3 text-xs">
          <p className="font-bold">Copy this now. It is not shown again.</p>
          <p className="break-all">
            Server: <code>{`${window.location.origin}/mcp`}</code>
          </p>
          <p className="break-all">
            Bearer token: <code>{token}</code>
          </p>
          <button
            type="button"
            className="btn-outline-ink"
            onClick={() => navigator.clipboard.writeText(token).then(() => setNote('Copied.'))}
          >
            Copy token
          </button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-ink" onClick={connect}>
          Connect an assistant
        </button>
        <button type="button" className="btn-ghost-ink px-3" onClick={disconnect}>
          Disconnect
        </button>
      </div>
      <p aria-live="polite" className="mt-2 text-xs font-semibold">
        {note}
      </p>
    </div>
  );
}
