import ResearchRun from "../models/ResearchRun.js";
import { runArchitecture } from "../agents/researchAgents.js";
import { evaluateRun } from "../services/evaluation.js";
import mongoose from "mongoose";

const architectures = [
  { id: "iterative", name: "Fast single-agent search", description: "One focused web search followed by a concise cited answer." },
  { id: "parallel", name: "Planner + parallel workers", description: "A planner splits the query and independent workers search subtopics concurrently." },
  { id: "reflection", name: "Reflection / critique", description: "An initial report is critiqued, gaps are searched, and the report is revised." }
];

function requireDatabase(res) {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({
    message: "Database unavailable. Configure MONGO_URI in server/.env and restart the server."
  });
  return false;
}

async function executeRun(runId) {
  const run = await ResearchRun.findById(runId);
  if (!run) return;
  try {
    run.status = "planning"; run.startedAt = new Date(); await run.save();
    const log = async (stage, message, output) => {
      const latest = await ResearchRun.findById(runId);
      latest.steps.push({ stage, message, output, startedAt: new Date(), finishedAt: new Date() });
      if (stage === "searching") latest.status = "searching";
      if (stage === "synthesizing" || stage === "critiquing") latest.status = "synthesizing";
      latest.progress = Math.min(90, latest.steps.length * 12);
      await latest.save();
    };
    const result = await runArchitecture(run.architecture, run.query, log);
    const latest = await ResearchRun.findById(runId);
    latest.plan = result.plan;
    latest.sources = result.sources;
    latest.report = result.report;
    latest.evaluation = evaluateRun(latest);
    latest.status = "completed"; latest.progress = 100; latest.completedAt = new Date();
    await latest.save();
  } catch (error) {
    await ResearchRun.findByIdAndUpdate(runId, {
      status: "failed", error: error.message, completedAt: new Date()
    });
  }
}

export async function submitResearch(req, res) {
  if (!requireDatabase(res)) return;
  const { query, architecture = "iterative" } = req.body;
  if (!query || typeof query !== "string" || query.trim().length < 3)
    return res.status(400).json({ message: "Enter a research question with at least 3 characters." });
  if (!architectures.some(a => a.id === architecture))
    return res.status(400).json({ message: "Invalid architecture." });
  const run = await ResearchRun.create({ query: query.trim(), architecture, status: "queued" });
  setImmediate(() => executeRun(run._id));
  res.status(202).json({ success: true, researchId: run._id, status: run.status, message: "Research queued." });
}

export async function getStatus(req, res) {
  if (!requireDatabase(res)) return;
  const run = await ResearchRun.findById(req.params.id).select("status progress error query architecture createdAt");
  if (!run) return res.status(404).json({ message: "Research run not found." });
  res.json(run);
}

export async function getResult(req, res) {
  if (!requireDatabase(res)) return;
  const run = await ResearchRun.findById(req.params.id);
  if (!run) return res.status(404).json({ message: "Research run not found." });
  if (run.status !== "completed") return res.status(409).json({ message: "Research is not complete yet.", status: run.status });
  res.json(run);
}

export async function getTrace(req, res) {
  if (!requireDatabase(res)) return;
  const run = await ResearchRun.findById(req.params.id).select("query architecture status steps sources evaluation");
  if (!run) return res.status(404).json({ message: "Research run not found." });
  res.json(run);
}

export async function listArchitectures(req, res) { res.json(architectures); }

export async function getHistory(req, res) {
  if (!requireDatabase(res)) return;
  const runs = await ResearchRun.find().sort({ createdAt: -1 }).limit(20)
    .select("query architecture status progress createdAt completedAt");
  res.json(runs);
}

export async function compareArchitectures(req, res) {
  if (!requireDatabase(res)) return;
  const { query } = req.body;
  if (!query || typeof query !== "string" || query.trim().length < 3)
    return res.status(400).json({ message: "Enter a research question with at least 3 characters." });
  const comparison = await ResearchRun.create({ query: query.trim(), architecture: "comparison", status: "queued" });
  setImmediate(async () => {
    try {
      await ResearchRun.findByIdAndUpdate(comparison._id, { status: "planning", startedAt: new Date() });
      const results = [];
      for (const arch of architectures) {
        const child = await ResearchRun.create({ query: query.trim(), architecture: arch.id, status: "planning" });
        await executeRun(child._id);
        const finished = await ResearchRun.findById(child._id);
        results.push({ architecture: arch.id, status: finished.status, evaluation: finished.evaluation, report: finished.report, sources: finished.sources, error: finished.error });
      }
      const successful = results.filter(x => x.status === "completed");
      const ranked = successful.sort((a,b) => (b.evaluation?.overall || 0) - (a.evaluation?.overall || 0));
      await ResearchRun.findByIdAndUpdate(comparison._id, {
        status: "completed", progress: 100, completedAt: new Date(),
        report: JSON.stringify({ results, ranking: ranked.map(x => ({ architecture: x.architecture, score: x.evaluation.overall })) }, null, 2),
        evaluation: { ranking: ranked.map(x => ({ architecture: x.architecture, score: x.evaluation.overall })), note: "Heuristic comparison; inspect traces and sources before drawing conclusions." }
      });
    } catch (e) {
      await ResearchRun.findByIdAndUpdate(comparison._id, { status: "failed", error: e.message });
    }
  });
  res.status(202).json({ success: true, researchId: comparison._id, status: "queued", message: "Architecture comparison queued." });
}
