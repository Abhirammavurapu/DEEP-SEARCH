import { useEffect, useState } from "react";
import { Search, Sparkles, Clock3, BookOpen, Activity, ChevronRight, ExternalLink, LoaderCircle, GitCompareArrows, BrainCircuit } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const architectures = [
  { id:"iterative", name:"Fast research", desc:"One web search and a concise answer with sources." },
  { id:"parallel", name:"Parallel agents", desc:"Independent workers investigate subtopics." },
  { id:"reflection", name:"Reflection agent", desc:"Critiques and improves its first report." }
];

export default function App() {
  const [query,setQuery] = useState("");
  const [architecture,setArchitecture] = useState("iterative");
  const [busy,setBusy] = useState(false);
  const [active,setActive] = useState(null);
  const [status,setStatus] = useState(null);
  const [result,setResult] = useState(null);
  const [history,setHistory] = useState([]);
  const [error,setError] = useState("");
  const [compare,setCompare] = useState(false);

  async function request(path, options={}) {
    const response = await fetch(`${API}${path}`, {
      ...options, headers:{ "Content-Type":"application/json", ...(options.headers||{}) }
    });
    const data = await response.json().catch(()=>({message:"Server returned an invalid response."}));
    if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
    return data;
  }
  async function loadHistory() {
    try { setHistory(await request("/research/history")); } catch {}
  }
  useEffect(()=>{ loadHistory(); },[]);

  async function startResearch(e) {
    e.preventDefault();
    if (query.trim().length < 3) { setError("Please enter a research question (at least 3 characters)."); return; }
    setError(""); setResult(null); setStatus(null); setBusy(true);
    try {
      const data = compare
        ? await request("/research/compare",{method:"POST",body:JSON.stringify({query})})
        : await request("/research/query",{method:"POST",body:JSON.stringify({query,architecture})});
      setActive(data.researchId);
    } catch(err) { setError(err.message); setBusy(false); }
  }

  useEffect(()=>{
    if (!active) return;
    let stopped = false;
    const poll = async () => {
      try {
        const s = await request(`/research/${active}/status`);
        if (stopped) return;
        setStatus(s);
        if (s.status === "completed") {
          const r = await request(`/research/${active}/result`);
          if (!stopped) { setResult(r); setBusy(false); loadHistory(); }
        } else if (s.status === "failed") {
          setError(s.error || "Research failed."); setBusy(false); loadHistory();
        } else {
          setTimeout(poll, 1000);
        }
      } catch(err) { if (!stopped) { setError(err.message); setBusy(false); } }
    };
    poll();
    return ()=>{ stopped = true; };
  },[active]);

  async function openRun(id) {
    setActive(null); setResult(null); setError(""); setBusy(false);
    try {
      const s = await request(`/research/${id}/status`);
      setStatus(s);
      if (s.status === "completed") setResult(await request(`/research/${id}/result`));
      else { setActive(id); setBusy(true); }
    } catch(e) { setError(e.message); }
  }

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon"><BrainCircuit size={22}/></div><div><b>NEXUS AI</b><small>DEEP RESEARCH ENGINE</small></div></div>
      <button className="new-btn" onClick={()=>{setActive(null);setResult(null);setStatus(null);setQuery("");setError("");setBusy(false);}}>＋ New research</button>
      <div className="side-label">WORKSPACE</div>
      <div className="side-link selected"><Activity size={17}/> Research studio</div>
      <div className="side-label recent-label">RECENT RESEARCH</div>
      <div className="history">{history.map(item=><button key={item._id} onClick={()=>openRun(item._id)} className="history-item"><span className={`dot ${item.status}`}></span><span>{item.query}</span></button>)}</div>
      <div className="side-footer"><span className="status-dot"></span> API connection configured locally</div>
    </aside>
    <main className="main">
      <header className="topbar"><span>Research workspace</span><span className="top-pill"><span className="status-dot"></span> Agent system</span></header>
      <section className="content">
        <div className="hero">
          <div className="eyebrow"><Sparkles size={14}/> AUTONOMOUS INTELLIGENCE</div>
          <h1>Go beyond the <span>surface.</span></h1>
          <p>Ask a question. NEXUS searches the web, checks evidence and builds a cited research report.</p>
        </div>
        <form className="search-card" onSubmit={startResearch}>
          <label htmlFor="question">WHAT WOULD YOU LIKE TO RESEARCH?</label>
          <textarea id="question" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. How is generative AI changing healthcare in 2026?" rows="3"/>
          <div className="search-bottom">
            <div className="select-wrap"><span>Architecture</span><select value={architecture} onChange={e=>setArchitecture(e.target.value)} disabled={compare}>{architectures.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
            <label className="compare-toggle"><input type="checkbox" checked={compare} onChange={e=>setCompare(e.target.checked)}/> Compare all 3</label>
            <button className="search-btn" type="submit" disabled={busy}><Search size={17}/>{busy?"Researching...":"Start research"}</button>
          </div>
        </form>
        {error && <div className="error">{error}</div>}
        {busy && <div className="progress-card"><div className="spin"><LoaderCircle size={22}/></div><div className="progress-info"><b>{status?.status || "queued"} — Research in progress</b><span>{status?.query || query}</span><div className="progress-track"><div style={{width:`${status?.progress || 8}%`}}/></div></div><strong>{status?.progress || 8}%</strong></div>}
        {result && <section className="report">
          <div className="report-head"><div><div className="eyebrow"><BookOpen size={14}/> RESEARCH REPORT</div><h2>{result.query}</h2></div><span className="complete">Completed</span></div>
          {result.architecture === "comparison" ? <ComparisonReport report={result.report}/> : <>
            <div className="metrics"><div><small>SOURCES</small><b>{result.sources?.length || 0}</b></div><div><small>ARCHITECTURE</small><b>{architectures.find(a=>a.id===result.architecture)?.name || result.architecture}</b></div><div><small>EVALUATION</small><b>{result.evaluation?.overall ?? "—"}/100</b></div></div>
            <article className="markdown">{result.report}</article>
            <h3>Sources & references</h3><div className="sources">{(result.sources||[]).map((s,i)=><a key={s.url} href={s.url} target="_blank" rel="noreferrer"><span className="source-num">{i+1}</span><span><b>{s.title}</b><small>{s.domain || s.url}</small></span><ExternalLink size={15}/></a>)}</div>
            {result.evaluation && <p className="evaluation-note">Evaluation: {result.evaluation.method}</p>}
          </>}
        </section>}
        {!result && !busy && <div className="architecture-section"><div className="section-heading"><div><span className="eyebrow">BUILT FOR COMPLEX QUESTIONS</span><h2>Three ways to think.</h2></div><span className="muted">Choose one or compare all</span></div><div className="architecture-grid">{architectures.map((a,i)=><div className="arch-card" key={a.id}><div className="arch-number">0{i+1}</div><h3>{a.name}</h3><p>{a.desc}</p></div>)}</div></div>}
        <footer> NEXUS AI <span>·</span> Research grounded in discoverable web sources</footer>
      </section>
    </main>
  </div>;
}

function ComparisonReport({report}) {
  let data; try { data = JSON.parse(report); } catch { return <pre>{report}</pre>; }
  return <div className="comparison"><h3>Architecture comparison</h3>{(data.results||[]).map(r=><div className="compare-row" key={r.architecture}><div><b>{r.architecture}</b><small>{r.evaluation?.sourceCount || 0} sources · {r.evaluation?.reportWords || 0} report words</small></div><strong>{r.evaluation?.overall ?? "Failed"}/100</strong></div>)}<p className="evaluation-note">Scores are heuristic signals, not a guarantee of factual accuracy. Review each run's sources and trace.</p></div>;
}
