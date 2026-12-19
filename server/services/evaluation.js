export function evaluateRun(run) {
  const sources = run.sources || [];
  const domains = new Set(sources.map(s => s.domain).filter(Boolean));
  const words = (run.report || "").trim().split(/\s+/).filter(Boolean).length;
  const sourceScore = Math.min(100, sources.length * 12);
  const diversityScore = Math.min(100, domains.size * 20);
  const depthScore = Math.min(100, words / 8);
  const overall = Math.round(sourceScore * 0.4 + diversityScore * 0.25 + depthScore * 0.35);
  return {
    overall, sourceCoverage: Math.round(sourceScore),
    domainDiversity: Math.round(diversityScore), reportDepth: Math.round(depthScore),
    sourceCount: sources.length, uniqueDomains: domains.size, reportWords: words,
    method: "Heuristic proxy: 40% source count, 25% unique domains, 35% report word count. Not a factuality guarantee."
  };
}
