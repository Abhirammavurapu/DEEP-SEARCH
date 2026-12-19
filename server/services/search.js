async function search(query, includeAnswer) {
  if (!process.env.TAVILY_API_KEY) throw new Error("TAVILY_API_KEY is missing. Add it to server/.env.");
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: process.env.TAVILY_API_KEY,
      query, search_depth: "basic",
      max_results: Number(process.env.TAVILY_MAX_RESULTS || 4),
      include_answer: includeAnswer, include_raw_content: false
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail || data.message || `Tavily search failed (${response.status})`);
  return {
    answer: data.answer || "",
    sources: (data.results || []).map(x => ({
      title: x.title || x.url, url: x.url, content: x.content || "",
      score: x.score || 0, domain: (() => { try { return new URL(x.url).hostname; } catch { return ""; } })()
    }))
  };
}

export async function webSearch(query) {
  return (await search(query, false)).sources;
}

export async function webSearchWithAnswer(query) {
  return search(query, true);
}
