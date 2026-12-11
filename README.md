# AI SOC Memory System

**Never investigate the same incident twice.** An AI-powered memory for a Security Operations Center: analysts upload SIEM reports, an **n8n** pipeline parses them, creates **OpenAI** embeddings and stores them in **Pinecone** — so when a similar alert fires later, relevant past investigations surface instantly through vector similarity search (RAG).

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white) ![n8n](https://img.shields.io/badge/n8n-workflow-ea4b71?logo=n8n&logoColor=white) ![Pinecone](https://img.shields.io/badge/Pinecone-vector%20DB-000?logo=pinecone)

## How it works

```
Ingestion console ──multipart POST──▶ n8n webhook
                                         │
                        parse report ────┤
                 OpenAI embeddings ──────┤
          Pinecone (vectors + metadata) ─┤──▶ similarity search for new alerts
       Supabase / Flask (case records) ──┘
```

1. **Ingest** — the analyst drops a SIEM artifact (PDF, CSV, JSON, log) and tags the threat vector.
2. **Embed** — the workflow extracts the investigation text and turns it into vectors with OpenAI.
3. **Remember** — vectors and metadata (analyst, category, file) are upserted into Pinecone.
4. **Recall** — new incidents are matched against past cases so analysts reuse what already worked.

### Request format

`multipart/form-data` with three fields:

| Field | Value |
| --- | --- |
| `data` | the uploaded report file |
| `analyst` | analyst ID / name |
| `category` | `Auto-Detect`, `Brute Force`, `Malware`, `Phishing` or `PowerShell Execution` |

## Features

- Drag-and-drop ingestion console with file preview and remove
- Threat-vector picker (or let the AI agents auto-detect)
- Live pipeline tracker (Ingest → Embed → Remember → Recall) while the upload is in flight
- Clear success / error feedback, responsive layout, reduced-motion friendly

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Lucide icons |
| Automation | n8n |
| AI / RAG | OpenAI embeddings, Pinecone vector search |
| Backend & data | Flask, Supabase |

## Run locally

```bash
git clone https://github.com/Hassan-Shahzad2/Soc_Security.git
cd Soc_Security
npm install
npm run dev        # http://localhost:5173
```

By default the console posts to a local n8n test webhook (`http://localhost:5678/webhook-test/soc-ingest`). Point it at another workflow with `.env.local`:

```bash
VITE_WEBHOOK_URL=https://your-n8n-instance/webhook/soc-ingest
```

## Build & deploy

```bash
npm run build      # static files in ./dist
```

Deploy `dist/` to any static host. On **Render** (Static Site): build command `npm install && npm run build`, publish directory `dist`, and set `VITE_WEBHOOK_URL` to your production webhook.

## Author

**Muhammad Hassan Shahzad** — AI Systems Developer · [GitHub](https://github.com/Hassan-Shahzad2) · [LinkedIn](https://www.linkedin.com/in/muhammad-hassan-shahzad-182439388)
