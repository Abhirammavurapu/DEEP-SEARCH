# NEXUS AI — Agentic Deep Research Platform (MERN)

A complete MERN implementation of an agentic deep-research service.

## Features
- React research dashboard with working query submission, progress polling, report display and run history.
- Express API with asynchronous background research execution.
- MongoDB persistence for runs, plans, steps, sources, reports and evaluations.
- Tavily web search and Google Gemini synthesis (API keys required).
- Three structurally different architectures:
  1. `iterative`: the fast default; one basic Tavily search returns a concise answer and its source references without waiting for Gemini synthesis.
  2. `parallel`: planner creates subtopics, workers research them concurrently, synthesizer combines.
  3. `reflection`: researcher drafts, critic identifies gaps, researcher revises.
- Architecture comparison endpoint with a transparent heuristic evaluation.
- Per-run trace of planning, searching, critique and synthesis steps.
- API health endpoint and Postman collection.

## Requirements
- Node.js 20+
- MongoDB Atlas or local MongoDB
- Gemini API key: https://aistudio.google.com/app/apikey
- Tavily API key: https://tavily.com/

## Setup
1. Extract the ZIP and open `NEXUS_AI_COMPLETE` in VS Code.
2. In `server`, copy `.env.example` to `.env` and fill in the values.
3. Install and start backend:
   ```bash
   cd server
   npm install
   npm run dev
   ```
4. In a second terminal:
   ```bash
   cd client
   npm install
   npm run dev
   ```
5. Open the Vite URL, normally http://localhost:5173.

Do not commit `.env` or expose API keys.

## Environment
`MONGO_URI`, `GEMINI_API_KEY`, `TAVILY_API_KEY` are required for full research.
The server still starts without API keys, but research requests return a clear configuration error.
`GEMINI_MODEL` defaults to `gemini-3.8-flash`.
Transient Gemini `429` and `503` errors are retried up to three times with increasing delays.
`TAVILY_MAX_RESULTS` defaults to 4. Tavily uses basic search depth for faster results.

## API
- `GET /api/health`
- `POST /api/research/query` body: `{ "query": "...", "architecture": "iterative" }`
- `GET /api/research/:id/status`
- `GET /api/research/:id/result`
- `GET /api/research/:id/trace`
- `GET /api/research/architectures`
- `POST /api/research/compare` body: `{ "query": "..." }`
- `GET /api/research/history`

Research submission returns immediately with a run ID. Poll status, then retrieve result and trace.

## Evaluation
Comparison evaluates each architecture using source count, unique domains, and report depth as transparent proxies. These are heuristic signals, not proof of factual correctness. The full scores and rationale are persisted with the comparison run.

## Notes
This is a complete runnable application scaffold, but external services require your own keys and a reachable MongoDB instance. API availability, free-tier limits, model names and provider policies can change.
