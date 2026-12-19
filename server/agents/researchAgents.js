import { askGemini, extractJson } from "../services/llm.js";
import { webSearch, webSearchWithAnswer } from "../services/search.js";

const compact = sources => sources.map((s,i) =>
  `[${i+1}] ${s.title}\nURL: ${s.url}\n${s.content.slice(0,1200)}`).join("\n\n");

async function makePlan(query) {
  const raw = await askGemini(`Create a focused research plan for this query: ${query}
Return ONLY JSON: {"plan":["subtopic 1","subtopic 2","subtopic 3","subtopic 4"]}`);
  const obj = extractJson(raw);
  return Array.isArray(obj.plan) && obj.plan.length ? obj.plan.slice(0,5) : [query];
}

async function synthesize(query, plan, sources, extra = "") {
  return askGemini(`You are a careful research analyst. Answer the user's question using only the supplied research material.
Query: ${query}
Research plan: ${plan.join("; ")}
${extra}
Sources:
${compact(sources)}
Write a useful report with: Executive summary, Key findings, Detailed analysis, Limitations / uncertainty, Conclusion.
Cite claims inline using [1], [2] matching the numbered source list. Never invent sources or facts. If evidence is insufficient, say so.`);
}

export async function runArchitecture(architecture, query, log) {
  if (architecture === "iterative") {
    const plan = [query];
    await log("planning", "Preparing a focused search", { query });
    await log("searching", "Searching the web", { query });
    const { answer, sources } = await webSearchWithAnswer(query);
    await log("synthesizing", "Preparing the search answer and source references", { sourceCount: sources.length });
    const references = sources.map((source, index) => `[${index + 1}] ${source.title}`).join("\n");
    const report = answer
      ? `${answer}\n\nSources consulted:\n${references}`
      : await synthesize(query, plan, sources, "Keep the answer concise and prioritize the most useful supported findings.");
    return { plan, sources, report };
  }

  await log("planning", "Creating research plan", { query });
  const plan = await makePlan(query);
  await log("planning", "Research plan created", { plan });

  if (architecture === "parallel") {
    await log("searching", "Launching parallel research workers", { workers: plan.length });
    const results = await Promise.all(plan.map(async topic => {
      const found = await webSearch(`${query} — ${topic}`);
      return found;
    }));
    const sources = [...new Map(results.flat().map(s => [s.url, s])).values()];
    await log("synthesizing", "Combining parallel worker findings", { sourceCount: sources.length });
    const report = await synthesize(query, plan, sources, "Research was gathered by independent parallel workers.");
    return { plan, sources, report };
  }

  if (architecture === "reflection") {
    const firstTopics = plan.slice(0,3);
    await log("searching", "Gathering initial evidence", { topics: firstTopics });
    let sources = (await Promise.all(firstTopics.map(webSearch))).flat();
    sources = [...new Map(sources.map(s => [s.url, s])).values()];
    await log("synthesizing", "Creating first research draft", { sourceCount: sources.length });
    const draft = await synthesize(query, plan, sources);
    await log("critiquing", "Critic reviewing draft for missing evidence", {});
    const critique = await askGemini(`Review this research draft for unanswered parts, weak evidence and missing perspectives.
Question: ${query}
Draft: ${draft}
Return 3 concise search queries to fill important gaps, one per line. Do not include commentary.`);
    const gapQueries = critique.split("\n").map(x => x.replace(/^\s*[-*\d.)]+\s*/, "").trim()).filter(Boolean).slice(0,3);
    if (gapQueries.length) {
      await log("searching", "Searching for evidence to address critique", { gapQueries });
      const more = (await Promise.all(gapQueries.map(webSearch))).flat();
      sources = [...new Map([...sources, ...more].map(s => [s.url, s])).values()];
    }
    await log("synthesizing", "Producing revised report", { sourceCount: sources.length });
    const report = await synthesize(query, plan, sources, `A critique identified these gaps; address them where evidence allows: ${critique}`);
    return { plan, sources, report };
  }

  throw new Error("Unknown architecture. Use iterative, parallel, or reflection.");
}
