import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileUp,
  Fingerprint,
  Loader2,
  Radar,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";

/** n8n webhook that parses the report, embeds it (OpenAI) and stores it in Pinecone. */
const WEBHOOK_URL = import.meta.env.VITE_WEBHOOK_URL ?? "http://localhost:5678/webhook-test/soc-ingest";
const ACCEPT = ".pdf,.csv,.json,.log,.txt";

const categories = [
  { value: "Auto-Detect", label: "Auto-detect", hint: "Let the AI agents classify it", icon: BrainCircuit },
  { value: "Brute Force", label: "Brute force", hint: "Credential stuffing, password spray", icon: Fingerprint },
  { value: "Malware", label: "Malware", hint: "Payload & sample analysis", icon: ShieldAlert },
  { value: "Phishing", label: "Phishing", hint: "Campaigns & lure emails", icon: Radar },
  { value: "PowerShell Execution", label: "PowerShell", hint: "Suspicious script execution", icon: Activity },
];

const pipeline = [
  { icon: FileUp, title: "Ingest", text: "SIEM report is received by the n8n webhook." },
  { icon: BrainCircuit, title: "Embed", text: "OpenAI turns the investigation into vectors." },
  { icon: Database, title: "Remember", text: "Vectors + metadata are stored in Pinecone." },
  { icon: Search, title: "Recall", text: "Similar past incidents surface for the next analyst." },
];

type Status = { kind: "idle" } | { kind: "sending"; step: number } | { kind: "ok" } | { kind: "error"; message: string };

const fmtSize = (b: number) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`);

export default function App() {
  const [analyst, setAnalyst] = useState("Lead-Analyst-01");
  const [category, setCategory] = useState("Auto-Detect");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setFile(f);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setStatus({ kind: "error", message: "Attach a SIEM report (PDF, CSV, JSON or log) to ingest." });
      return;
    }
    const body = new FormData();
    body.append("data", file);
    body.append("analyst", analyst.trim() || "Unknown analyst");
    body.append("category", category);

    setStatus({ kind: "sending", step: 0 });
    // visual progress through the pipeline while the request is in flight
    timer.current = window.setInterval(() => {
      setStatus((s) => (s.kind === "sending" ? { kind: "sending", step: Math.min(s.step + 1, pipeline.length - 1) } : s));
    }, 900);

    try {
      const res = await fetch(WEBHOOK_URL, { method: "POST", body });
      if (!res.ok) throw new Error(`Server returned status ${res.status}`);
      setStatus({ kind: "ok" });
      setFile(null);
    } catch (err) {
      setStatus({ kind: "error", message: `${(err as Error).message}. Check that the n8n workflow is live.` });
    } finally {
      window.clearInterval(timer.current);
    }
  }

  const sending = status.kind === "sending";

  return (
    <div className="relative min-h-svh overflow-hidden bg-void text-slate-100">
      <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -left-32 top-10 h-[420px] w-[420px] rounded-full bg-cyan/15 blur-[140px]" aria-hidden />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[460px] w-[460px] rounded-full bg-sky/15 blur-[150px]" aria-hidden />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan to-sky text-void">
            <ShieldCheck size={20} strokeWidth={2.4} />
          </span>
          <span className="font-bold tracking-tight">SOC Memory</span>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/5 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-cyan">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan shadow-[0_0_8px_var(--color-cyan)]" />
          Pipeline online
        </span>
      </header>

      <main className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-4 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:pt-10">
        {/* ── Story ── */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
          <h1 className="text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold leading-[1.04] tracking-tight">
            Never investigate the
            <span className="block bg-gradient-to-r from-cyan to-sky bg-clip-text text-transparent">same incident twice.</span>
          </h1>
          <p className="mt-5 max-w-md text-[15.5px] leading-relaxed text-slate-400">
            An AI memory for your Security Operations Center. Drop a SIEM report and it's parsed, embedded and stored — so the next time a similar
            alert fires, analysts instantly see how it was handled before.
          </p>

          <ol className="relative mt-9 grid gap-3">
            {pipeline.map((p, i) => {
              const active = sending && status.step === i;
              const done = (sending && status.step > i) || status.kind === "ok";
              return (
                <motion.li
                  key={p.title}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className={`relative flex items-center gap-4 overflow-hidden rounded-2xl border px-4 py-3 transition-colors ${
                    active ? "border-cyan/60 bg-cyan/10" : done ? "border-emerald-400/30 bg-emerald-400/5" : "border-white/8 bg-white/[0.03]"
                  }`}
                >
                  {active && <span className="scanline absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-cyan/25 to-transparent" aria-hidden />}
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      done ? "bg-emerald-400/15 text-emerald-300" : active ? "bg-cyan/20 text-cyan" : "bg-white/5 text-slate-400"
                    }`}
                  >
                    {done ? <CheckCircle2 size={20} /> : active ? <Loader2 size={20} className="animate-spin" /> : <p.icon size={20} />}
                  </span>
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <span className="font-mono text-[11px] text-slate-500">0{i + 1}</span>
                      {p.title}
                    </p>
                    <p className="text-[13px] text-slate-400">{p.text}</p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </motion.section>

        {/* ── Ingestion console ── */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="relative h-fit rounded-3xl border border-white/10 bg-panel/80 p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8),0_0_40px_-10px_rgba(0,242,254,0.25)] backdrop-blur-xl sm:p-8"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Ingest a report</h2>
            <span className="font-mono text-[11px] text-slate-500">POST · multipart</span>
          </div>

          <form onSubmit={onSubmit} className="mt-6 grid gap-6">
            <label className="grid gap-2">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">Analyst ID / name</span>
              <input
                value={analyst}
                onChange={(e) => setAnalyst(e.target.value)}
                required
                className="rounded-xl border border-white/10 bg-void/60 px-4 py-3 font-mono text-sm outline-none transition focus:border-cyan/60 focus:ring-4 focus:ring-cyan/10"
              />
            </label>

            <fieldset className="grid gap-2">
              <legend className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">Threat vector</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {categories.map((c) => {
                  const on = category === c.value;
                  return (
                    <label
                      key={c.value}
                      title={c.hint}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-medium transition ${
                        on ? "border-cyan/60 bg-cyan/10 text-cyan" : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                      } ${c.value === "Auto-Detect" ? "col-span-2 sm:col-span-1" : ""}`}
                    >
                      <input type="radio" name="category" value={c.value} checked={on} onChange={() => setCategory(c.value)} className="sr-only" />
                      <c.icon size={16} />
                      {c.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-2">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">SIEM report payload</span>
              <button
                type="button"
                onClick={() => input.current?.click()}
                onDragEnter={(e) => (e.preventDefault(), setDrag(true))}
                onDragOver={(e) => e.preventDefault()}
                onDragLeave={() => setDrag(false)}
                onDrop={onDrop}
                className={`group grid place-items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
                  drag ? "border-cyan bg-cyan/10" : "border-white/12 bg-void/40 hover:border-cyan/50"
                }`}
              >
                <motion.span animate={{ y: drag ? -4 : 0 }} className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan/10 text-cyan">
                  <FileUp size={22} />
                </motion.span>
                <span className="text-sm text-slate-300">
                  Drag & drop a log here, or <span className="font-semibold text-cyan underline-offset-4 group-hover:underline">browse files</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">PDF · CSV · JSON · LOG · TXT</span>
              </button>
              <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

              <AnimatePresence>
                {file && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{file.name}</span>
                      <span className="font-mono text-[11px] text-slate-500">{fmtSize(file.size)}</span>
                    </span>
                    <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white">
                      <Trash2 size={16} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="submit"
              disabled={sending}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan to-sky font-bold text-void shadow-[0_12px_34px_-10px_rgba(0,242,254,0.7)] disabled:cursor-wait disabled:opacity-80"
            >
              {sending ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Transmitting to AI pipeline…
                </>
              ) : (
                <>
                  <ShieldCheck size={18} /> Ingest & launch pipeline
                </>
              )}
            </motion.button>

            <AnimatePresence mode="wait">
              {(status.kind === "ok" || status.kind === "error") && (
                <motion.p
                  key={status.kind}
                  role="status"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
                    status.kind === "ok" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-red-400/30 bg-red-400/10 text-red-200"
                  }`}
                >
                  {status.kind === "ok" ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <XCircle size={18} className="mt-0.5 shrink-0" />}
                  {status.kind === "ok" ? "Payload ingested — the investigation is now part of the SOC memory." : status.message}
                </motion.p>
              )}
            </AnimatePresence>
          </form>
        </motion.section>
      </main>

      <footer className="relative mx-auto max-w-6xl px-5 pb-8 text-[12px] text-slate-500 sm:px-8">
        n8n · OpenAI embeddings · Pinecone vector search · Flask · Supabase
      </footer>
    </div>
  );
}
