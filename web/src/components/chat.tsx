'use client';

import type { Cart, Preview } from '@twiggy/contracts';
import { AnimatePresence, motion } from 'motion/react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import type { AgentEvent, ChatMessage, Pending, TraceEntry } from '@/agent/types';
import { api } from './api';
import { EmptyTiffinArt } from './artwork';
import {
  AlertIcon,
  ChevronDownIcon,
  LockLatchIcon,
  MicIcon,
  RefreshIcon,
  SendIcon,
  WaveformIcon,
} from './icons';
import { say, speechRecognition } from './voice';

const IDEAS = [
  'Something spicy under ₹300, within 30 minutes',
  'A light lunch',
  'kuch meetha mangao',
];

function Trace({ entries }: { entries: TraceEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <details className="group mt-3 border-t border-ink/15 pt-2 text-xs text-ink-muted">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg px-1 font-semibold text-ink-muted transition hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronDownIcon className="h-3.5 w-3.5 text-mirch-deep transition-transform group-open:rotate-180" />
        <span>
          {entries.length} tool {entries.length === 1 ? 'call' : 'calls'}
        </span>
      </summary>
      <ul className="mt-1.5 space-y-1.5">
        {entries.map((entry, index) => (
          <li
            key={`${entry.tool}-${index}`}
            className="break-all rounded-xl border border-ink/15 bg-alabaster px-3 py-2 leading-relaxed text-ink-muted tabular-nums"
          >
            <b className="font-bold text-ink">{entry.tool}</b>{' '}
            <span>{JSON.stringify(entry.args)}</span>{' '}
            <span aria-hidden="true" className="text-mirch-deep">
              →
            </span>{' '}
            <span
              className={
                entry.outcome === 'OK' ? 'font-bold text-ink' : 'font-bold text-mirch-deep'
              }
            >
              {entry.outcome}
            </span>{' '}
            <span>({entry.ms} ms)</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Chat({
  news,
  onCart,
  onOrder,
  onIdle,
}: {
  /** Order updates pushed by the server, oldest first. */
  news: string[];
  onCart: (cart: Cart) => void;
  onOrder: () => void;
  onIdle: () => Promise<void>;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<Pending['kind'] | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [live, setLive] = useState<TraceEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [configured, setConfigured] = useState(true);
  const [listening, setListening] = useState(false);
  const [canListen, setCanListen] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const [speaks, setSpeaks] = useState(false);

  useEffect(() => {
    setCanListen(!!speechRecognition());
    void api<{ messages: ChatMessage[]; pending: Pending['kind'] | null; configured: boolean }>(
      '/api/chat',
    ).then((data) => {
      setMessages(data.messages);
      setPending(data.pending);
      setConfigured(data.configured);
    });
  }, []);

  const told = useRef(0);
  useEffect(() => {
    const fresh = news.slice(told.current);
    told.current = news.length;
    if (fresh.length === 0) return;
    setMessages((all) => [
      ...all,
      ...fresh.map((content) => ({ role: 'assistant' as const, content })),
    ]);
  }, [news]);

  useEffect(() => {
    if (messages.length > 0) end.current?.scrollIntoView({ block: 'end' });
  }, [messages, live, busy, pending]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setDraft('');
    setPreview(null);
    setPending(null);
    setMessages((all) => [...all, { role: 'user', content: message }]);
    const trace: TraceEntry[] = [];
    let reply = '';
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message ?? 'That did not work. Try again.');
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const raw of events) {
          const event = JSON.parse(raw.replace(/^data: /, '')) as AgentEvent;
          if (event.type === 'tool') {
            trace.push(event.entry);
            setLive([...trace]);
          }
          if (event.type === 'text') reply += event.delta;
          if (event.type === 'cart') onCart(event.cart);
          if (event.type === 'preview') setPreview(event.preview);
          if (event.type === 'order') onOrder();
          if (event.type === 'done') setPending(event.pending);
        }
      }
    } catch (failure) {
      reply = (failure as Error).message;
    }
    setMessages((all) => [...all, { role: 'assistant', content: reply, trace }]);
    if (speaks) say(reply);
    setLive([]);
    setBusy(false);
    await onIdle();
  };

  const listen = () => {
    const Recognition = speechRecognition();
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    // Speech fills the box; the user still presses send.
    recognition.onresult = (event) => setDraft(event.results[0]?.[0]?.transcript ?? '');
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    setListening(true);
    recognition.start();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(draft);
  };

  const reset = async () => {
    await api('/api/chat', undefined, 'DELETE');
    setMessages([]);
    setPending(null);
    setPreview(null);
  };

  const yesLabel = pending === 'confirm' ? 'Place order' : 'Approve';

  return (
    <section className="flex h-full min-h-0 w-full min-w-0 flex-col bg-alabaster" aria-label="Chat">
      {/* Studio Sub-Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-ink/15 bg-alabaster px-3.5 py-2 sm:px-6 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="animate-signal h-2.5 w-2.5 shrink-0 rounded-full bg-mirch"
          />
          <div className="min-w-0">
            <h2 className="font-display text-base leading-tight font-extrabold tracking-[-0.02em] text-ink sm:text-lg">
              Genie
            </h2>
            <p className="truncate text-xs font-medium text-ink-muted">
              English, Hinglish, or हिंदी · Nothing ordered until you say yes
            </p>
          </div>
        </div>
        {canListen && (
          <button
            type="button"
            className={`ml-auto shrink-0 px-3 text-xs ${speaks ? 'btn-ink' : 'btn-ghost-ink border-ink/40'}`}
            aria-pressed={speaks}
            onClick={() => {
              if (speaks) window.speechSynthesis?.cancel();
              setSpeaks(!speaks);
            }}
          >
            Read aloud
          </button>
        )}
        <button
          type="button"
          className="btn-ghost-ink shrink-0 border-ink/40 px-3 text-xs hover:border-ink sm:px-3.5 sm:text-sm"
          onClick={reset}
          disabled={busy}
        >
          <RefreshIcon className="h-4 w-4 shrink-0" />
          <span>New chat</span>
        </button>
      </div>

      {/* Conversation Stage */}
      <div
        className="flex-1 space-y-4 overflow-y-auto px-3.5 py-4 sm:px-7 sm:py-6"
        role="log"
        aria-live="polite"
      >
        {!configured && (
          <div className="flex items-start gap-3 rounded-2xl border-2 border-ink bg-haldi-pale px-4 py-3 text-sm font-medium text-ink">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-mirch-deep" />
            <p>
              Chat needs an AI provider key on the server. The cart and MCP tools work without one.
            </p>
          </div>
        )}

        {messages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto flex min-h-full max-w-2xl flex-col justify-center py-4 sm:py-6"
          >
            <div className="flex flex-col gap-5 border-b-2 border-ink pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-mirch-deep">Your dining concierge</p>
                <h3 className="font-display text-[clamp(2.1rem,4.5vw,3.5rem)] leading-[0.95] font-extrabold tracking-[-0.038em] text-ink">
                  What are you in
                  <br />
                  the mood for?
                </h3>
                <p className="max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
                  Name a craving, a spice mood, or a rupee limit. Every suggestion respects your
                  saved diet and allergies.
                </p>
              </div>
              <EmptyTiffinArt className="h-24 w-28 shrink-0 self-start sm:self-end" />
            </div>

            {/* Authored Editorial Craving Rows */}
            <div className="mt-6">
              <p className="mb-2.5 text-xs font-bold text-ink-muted">Try asking</p>
              <div className="overflow-hidden rounded-2xl border-2 border-ink bg-alabaster">
                {IDEAS.map((idea, idx) => (
                  <button
                    type="button"
                    key={idea}
                    onClick={() => send(idea)}
                    className={`group flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-haldi sm:px-5 ${
                      idx > 0 ? 'border-t-2 border-ink/15' : ''
                    }`}
                  >
                    <span className="flex items-baseline gap-3.5">
                      <span className="font-display text-sm font-extrabold text-mirch-deep tabular-nums group-hover:text-ink">
                        0{idx + 1}
                      </span>
                      <span className="font-display text-base font-bold text-ink sm:text-lg">
                        {idea}
                      </span>
                    </span>
                    <SendIcon className="h-4 w-4 shrink-0 text-ink transition-transform group-hover:translate-x-1" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {messages.map((message, index) => (
          <motion.div
            key={`${index}-${message.role}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`w-fit max-w-[92%] break-words text-sm leading-relaxed sm:max-w-[82%] sm:text-[0.95rem] ${
              message.role === 'user'
                ? 'ml-auto rounded-[1.5rem] rounded-br-md border-2 border-ink bg-haldi px-4 py-3 font-semibold text-ink sm:px-5 sm:py-3.5'
                : 'rounded-[1.5rem] rounded-bl-md border-2 border-ink/20 bg-stone px-4 py-3.5 text-ink sm:px-5 sm:py-4'
            }`}
          >
            {message.role === 'assistant' && (
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-mirch-deep">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-mirch" />
                Genie
              </p>
            )}
            <p className="whitespace-pre-wrap">{message.content}</p>
            <Trace entries={message.trace ?? []} />
          </motion.div>
        ))}

        {busy && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-fit max-w-[88%] rounded-[1.5rem] rounded-bl-md border-2 border-ink/20 bg-stone px-4 py-3.5 text-sm text-ink"
          >
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="inline-flex items-center gap-1.5">
                <span className="animate-simmer-1 h-2 w-2 rounded-full bg-mirch" />
                <span className="animate-simmer-2 h-2 w-2 rounded-full bg-haldi" />
                <span className="animate-simmer-3 h-2 w-2 rounded-full bg-ink" />
              </span>
              <span className="font-semibold text-ink">
                {live.length > 0 ? `Running ${live.at(-1)?.tool}…` : 'Thinking…'}
              </span>
            </div>
            <Trace entries={live} />
          </motion.div>
        )}
        <div ref={end} />
      </div>

      {/* THE CEREMONIAL CONFIRM GATE — Full-bleed Kali Mirch Ink + Haldi */}
      <AnimatePresence>
        {pending && !busy && (
          <motion.div
            data-surface="dark"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="shrink-0 border-t-4 border-haldi bg-ink px-4 py-4 text-alabaster sm:px-6"
          >
            <div className="flex flex-wrap items-center gap-4">
              <div className="mr-auto flex min-w-0 items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-haldi bg-haldi text-ink">
                  <LockLatchIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-lg leading-tight font-extrabold text-alabaster tabular-nums sm:text-xl">
                    {preview ? (
                      <>
                        <span className="text-haldi">₹{preview.total}</span> from{' '}
                        {preview.restaurant.name}
                      </>
                    ) : (
                      'Waiting for your approval'
                    )}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-ink-soft sm:text-sm">
                    {preview
                      ? `About ${preview.eta_minutes} min · Cash on delivery`
                      : 'Nothing is placed until you say yes'}
                  </p>
                </div>
              </div>

              <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
                <button
                  type="button"
                  className="btn-haldi flex-1 sm:flex-initial"
                  onClick={() => send('yes')}
                >
                  {yesLabel}
                </button>
                <button
                  type="button"
                  className="btn-outline-light flex-1 sm:flex-initial"
                  onClick={() => send('no')}
                >
                  Not now
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Architectural Composer */}
      <form
        className="flex shrink-0 items-center gap-2 border-t-2 border-ink bg-alabaster p-3 sm:px-5 sm:py-3.5"
        onSubmit={submit}
      >
        <input
          className="field-architect min-w-0 flex-1 rounded-full border-ink/35 bg-stone/65 px-4 font-medium"
          aria-label="Message"
          placeholder="Ask in English, Hinglish, or हिंदी…"
          maxLength={1000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        {canListen && (
          <button
            type="button"
            className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition ${
              listening
                ? 'border-mirch bg-mirch text-alabaster'
                : 'border-ink bg-alabaster text-ink hover:bg-haldi'
            }`}
            aria-label="Speak your message"
            aria-pressed={listening}
            onClick={listen}
          >
            {listening ? (
              <WaveformIcon className="animate-signal h-4 w-4" />
            ) : (
              <MicIcon className="h-4 w-4" />
            )}
          </button>
        )}
        <button
          type="submit"
          className="btn-ink shrink-0 px-4 sm:px-6"
          disabled={busy || !draft.trim()}
        >
          <span>Send</span>
          <SendIcon className="hidden h-4 w-4 sm:block" />
        </button>
      </form>
    </section>
  );
}
