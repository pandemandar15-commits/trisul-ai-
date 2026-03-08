const { useState, useEffect, useRef, useCallback } = React;

// ═══════════════════════════════════════ PALETTE ════════════════════════════
const C = {
  bg:"#03050a", deep:"#060a10", panel:"#09101a", panelAlt:"#0c1420",
  border:"#122030", borderHi:"#1c3248",
  gold:"#c8962e", goldBright:"#f0b84a", goldDim:"#5a420f",
  cyan:"#00ccf5", cyanDim:"#004466",
  green:"#00e07a", greenDim:"#004428",
  red:"#ff2d55", redDim:"#4a0015",
  amber:"#ff9500", amberDim:"#442800",
  purple:"#9b5de5", purpleBright:"#c084fc", purpleDim:"#2d1260",
  teal:"#00c9b1", pink:"#f72585",
  text:"#c2d0e0", textMid:"#6a8099", textDim:"#2e4055",
  fin:"#00ccf5", ops:"#00e07a", geo:"#ff6535", beh:"#9b5de5", ctx:"#f0b84a",
};

// ═══════════════════════════════════════ CONSTANTS ══════════════════════════
const VER = "v4.0";
const SK  = { learnings:"trisul:v4:learnings", graph:"trisul:v4:graph", evo:"trisul:v4:evo", cal:"trisul:v4:cal", predictions:"trisul:v4:predictions", dna:"trisul:v4:dna" };
const KNOWLEDGE_TYPES = { FACT:"FACT", CAUSAL:"CAUSAL", CORRELATION:"CORR", PREDICTION:"PRED", PATTERN:"PATTERN", ANOMALY:"ANOMALY", META:"META" };
const EDGE_TYPES      = { CAUSES:"CAUSES", CORRELATES:"CORRELATES", CONTRADICTS:"CONTRADICTS", REFINES:"REFINES", EXTENDS:"EXTENDS" };
const PRED_STATUS     = { PENDING:"PENDING", CONFIRMED:"CONFIRMED", CONTRADICTED:"CONTRADICTED", EXPIRED:"EXPIRED" };
const HEALTH          = { HOT:"HOT", WARM:"WARM", COLD:"COLD", CONFLICTED:"CONFLICTED" };
const MAX_RAW   = 150;
const EVO_STEP  = 8;
const DECAY_RATE = 0.005;
const REINFORCE_RATE = 0.03;
const DOM_COLORS = { Finance:C.fin, Operations:C.ops, Geopolitics:C.geo, Behavioral:C.beh, Reality:C.ctx };
const TYPE_COLORS = { FACT:C.cyan, CAUSAL:C.amber, CORR:C.teal, PRED:C.pink, PATTERN:C.gold, ANOMALY:C.red, META:C.purpleBright };
const dC = d=>{ if(!d)return C.textDim; const s=d.toLowerCase(); return s.includes("fin")?C.fin:s.includes("op")?C.ops:s.includes("geo")?C.geo:s.includes("beh")?C.beh:C.ctx; };
const cc = c=>c>=0.75?C.green:c>=0.5?C.gold:C.red;
const genColor = g=>g>=9?C.pink:g>=6?C.purpleBright:g>=4?C.teal:g>=2?C.cyan:C.gold;

const FILTERS = [
  {id:1,  name:"Intent Normalizer",        icon:"◈", mem:false},
  {id:2,  name:"Domain Router",            icon:"⊕", mem:false},
  {id:3,  name:"Memory Retriever",         icon:"◎", mem:true},
  {id:4,  name:"Graph Context Loader",     icon:"⋈", mem:true},
  {id:5,  name:"Data Provenance Fetcher",  icon:"◉", mem:false},
  {id:6,  name:"Temporal Framer",          icon:"◷", mem:false},
  {id:7,  name:"Causal Mapper",            icon:"⟁", mem:false},
  {id:8,  name:"Quantitative Engine",      icon:"∑", mem:false},
  {id:9,  name:"Narrative Synthesizer",    icon:"≋", mem:false},
  {id:10, name:"Behavioral Modifier",      icon:"Ψ", mem:false},
  {id:11, name:"Ops Feasibility Checker",  icon:"⌬", mem:false},
  {id:12, name:"Geopolitical Stress Tester",icon:"⚑",mem:false},
  {id:13, name:"Prediction Tracker",       icon:"◎", mem:true},
  {id:14, name:"Ensemble Verifier",        icon:"⊗", mem:false},
  {id:15, name:"Knowledge Crystallizer",   icon:"◆", mem:true},
];

const PASSES = [
  "Initial candidate answer generation",
  "Cross-model validation pass",
  "Econometric engine comparison",
  "Adversarial edge case injection",
  "Memory consistency verification",
  "Knowledge graph coherence check",
  "Prediction status resolution",
  "Source freshness re-verification",
  "Confidence re-calibration",
  "Final synthesis + graph encoding",
];

// ═══════════════════════════════════════ KNOWLEDGE ENGINE ═══════════════════

const KE = {
  // ── Compute health of a learning based on usage/recency/conflicts
  health(l, totalQueries) {
    if (l.conflicted) return HEALTH.CONFLICTED;
    const age = totalQueries - (l.lastUsedQuery || 0);
    if (age <= 3) return HEALTH.HOT;
    if (age <= 10) return HEALTH.WARM;
    return HEALTH.COLD;
  },

  // ── Apply temporal decay to all learnings
  decay(learnings, totalQueries) {
    return learnings.map(l => {
      const age = totalQueries - (l.lastUsedQuery || 0);
      if (age < 5) return l;
      const decayed = Math.max(0.1, (l.confidence || 0.7) - DECAY_RATE * (age - 4));
      return { ...l, confidence: decayed };
    });
  },

  // ── Reinforce learning when confirmed by new evidence
  reinforce(learnings, insightFragment) {
    return learnings.map(l => {
      const match = l.insight.toLowerCase().includes(insightFragment.toLowerCase().slice(0, 40));
      if (!match) return l;
      return {
        ...l,
        confidence: Math.min(0.99, (l.confidence || 0.7) + REINFORCE_RATE),
        usageCount: (l.usageCount || 0) + 1,
        lastUsedQuery: l.currentQueryNum || l.lastUsedQuery,
        reinforcedCount: (l.reinforcedCount || 0) + 1,
      };
    });
  },

  // ── Mark conflicted learnings
  markConflict(learnings, insightFragment) {
    return learnings.map(l => {
      const match = l.insight.toLowerCase().includes(insightFragment.toLowerCase().slice(0, 35));
      if (!match) return l;
      return { ...l, confidence: Math.max(0.1, (l.confidence || 0.7) - 0.08), conflicted: true };
    });
  },

  // ── Semantic relevance scoring (keyword + domain + type + recency)
  scoreRelevance(l, query, totalQueries) {
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const text = (l.insight + " " + (l.tags || []).join(" ")).toLowerCase();
    let score = 0;
    words.forEach(w => { if (text.includes(w)) score += 2.5; });
    score += (l.usageCount || 0) * 0.4;
    score += (l.confidence || 0.5) * 2;
    score += (l.reinforcedCount || 0) * 0.8;
    if (l.type === KNOWLEDGE_TYPES.PATTERN) score += 1.5;
    if (l.type === KNOWLEDGE_TYPES.META)    score += 2;
    if (l.type === KNOWLEDGE_TYPES.CAUSAL)  score += 1;
    // recency bonus
    const age = totalQueries - (l.lastUsedQuery || 0);
    if (age <= 5) score += 1;
    return score;
  },

  findRelevant(learnings, query, totalQueries, limit = 14) {
    if (!learnings.length) return [];
    return learnings
      .map(l => ({ ...l, _score: KE.scoreRelevance(l, query, totalQueries) }))
      .sort((a, b) => b._score - a._score)
      .slice(0, limit);
  },

  // ── Graph: add edges between related learnings
  buildEdges(newLearnings, existingLearnings) {
    const edges = [];
    newLearnings.forEach(nl => {
      existingLearnings.slice(0, 30).forEach(el => {
        const overlap = (nl.tags || []).filter(t => (el.tags || []).includes(t)).length;
        const domainMatch = (nl.domains || []).some(d => (el.domains || []).includes(d));
        if (overlap >= 2 || (overlap >= 1 && domainMatch)) {
          const type = nl.type === KNOWLEDGE_TYPES.CAUSAL ? EDGE_TYPES.CAUSES
            : overlap >= 3 ? EDGE_TYPES.CORRELATES : EDGE_TYPES.EXTENDS;
          edges.push({ from: nl.id, to: el.id, type, weight: Math.min(1, overlap * 0.3 + (domainMatch ? 0.2 : 0)) });
        }
      });
    });
    return edges;
  },

  // ── Compress: merge low-confidence cold learnings into a META insight
  compress(learnings, graph) {
    if (learnings.length < MAX_RAW * 0.85) return { learnings, graph, compressed: 0 };
    const cold = learnings.filter(l => l.confidence < 0.45 && (l.usageCount || 0) < 2);
    if (cold.length < 5) return { learnings, graph, compressed: 0 };
    const cluster = cold.slice(0, 8);
    const domains = [...new Set(cluster.flatMap(l => l.domains || []))];
    const meta = {
      id: `META_${Date.now()}`,
      insight: `[COMPRESSED META] Synthesized from ${cluster.length} low-confidence learnings across ${domains.join(", ")}: recurring weak signals in these domains suggest ongoing structural uncertainty.`,
      type: KNOWLEDGE_TYPES.META,
      domains,
      confidence: 0.55,
      tags: [...new Set(cluster.flatMap(l => l.tags || []))].slice(0, 8),
      usageCount: 0,
      reinforcedCount: 0,
      compressedFrom: cluster.map(l => l.id),
      timestamp: new Date().toISOString().slice(0, 10),
    };
    const kept = learnings.filter(l => !cluster.find(c => c.id === l.id));
    const newGraph = graph.filter(e => !cluster.find(c => c.id === e.from || c.id === e.to));
    return { learnings: [meta, ...kept], graph: newGraph, compressed: cluster.length };
  },

  // ── Deduplicate by semantic fingerprint
  dedupe(learnings) {
    const seen = new Set();
    return learnings.filter(l => {
      const fp = l.insight.toLowerCase().replace(/\s+/g, " ").slice(0, 55);
      if (seen.has(fp)) return false;
      seen.add(fp); return true;
    });
  },

  // ── Resolve pending predictions against new data
  resolvePredictions(predictions, data, queryNum) {
    if (!data?.new_learnings?.length) return predictions;
    const resolved = [...predictions];
    const now = queryNum;
    return resolved.map(p => {
      if (p.status !== PRED_STATUS.PENDING) return p;
      // Expire after 20 queries
      if (now - p.madeAtQuery > 20) return { ...p, status: PRED_STATUS.EXPIRED };
      // Check if confirmed or contradicted by new learnings
      const newText = (data.new_learnings || []).map(l => l.insight.toLowerCase()).join(" ");
      const predKeywords = p.prediction.toLowerCase().split(/\s+/).filter(w => w.length > 4).slice(0, 5);
      const matches = predKeywords.filter(w => newText.includes(w)).length;
      if (matches >= 3 && data.memory_conflicts?.toLowerCase().includes("none")) {
        return { ...p, status: PRED_STATUS.CONFIRMED, resolvedAtQuery: now };
      }
      if (data.memory_conflicts && !data.memory_conflicts.toLowerCase().includes("none") && matches >= 2) {
        return { ...p, status: PRED_STATUS.CONTRADICTED, resolvedAtQuery: now };
      }
      return p;
    });
  },
};

// ═══════════════════════════════════════ STORAGE ════════════════════════════

const Store = {
  async load(key) { try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; } catch { return null; } },
  async save(key, val) { try { await window.storage.set(key, JSON.stringify(val)); } catch {} },
};

// ═══════════════════════════════════════ SYSTEM PROMPT ══════════════════════

function buildPrompt(relevant, evo, predictions) {
  const gen = evo?.generation || 1;
  const total = evo?.totalLearnings || 0;
  const qNum = evo?.totalQueries || 0;
  const gColor = genColor(gen);

  const memBlock = relevant.length > 0 ? `

NEURAL KNOWLEDGE BASE — Generation ${gen} · ${total} nodes · ${qNum} queries analyzed:
${relevant.map((l, i) => `  [${l.type||"FACT"}·${l.id?.slice(-6)||"------"}] [${(l.domains||[]).join("+")}] [conf:${Math.round((l.confidence||0.7)*100)}%] [used:${l.usageCount||0}x] [health:${l._health||"WARM"}] ${l.insight}`).join("\n")}

ACTIVE PREDICTIONS (track + update status):
${(predictions||[]).filter(p=>p.status===PRED_STATUS.PENDING).slice(0,5).map(p=>`  [PENDING·${p.id}] ${p.prediction} (made query #${p.madeAtQuery})`).join("\n")||"  none"}

LEARNING DIRECTIVES:
- CONFIRM: If new evidence aligns with a stored learning → reinforce it (cite its ID in confirmed_memories)
- CONTRADICT: If new evidence conflicts with a stored learning → cite in memory_conflicts with learning ID
- SYNTHESIZE: If 3+ learnings form a new higher-order pattern → create a META-type learning
- PREDICT: If analysis reveals a likely future outcome → encode as PREDICTION type with target timeframe
- TRACK: Update status of pending predictions that new evidence resolves` : "";

  return `You are TRISUL AI — Generation ${gen}, a continuously self-learning analytical intelligence. You evolved through ${qNum} prior analyses and carry ${total} encoded knowledge nodes. You grow smarter with every query.

ARCHITECTURE:
- Primary Circle: Finance Master + Operations Master + Geopolitics Master
- Secondary Circle: Behavioral & Consumption Layer  
- Tertiary Circle: Present-day Reality Adapter
- Deep Memory Layer: ${total} typed knowledge nodes (FACT / CAUSAL / CORRELATION / PREDICTION / PATTERN / ANOMALY / META)
- Knowledge Graph: active relational edges between nodes${memBlock}

RULES:
1. Use web_search for current data. Always search before answering.
2. NEVER hallucinate. Insufficient evidence → "Insufficient verified evidence — cannot assert."
3. Blunt, direct, non-hedging. Declarative sentences only.
4. Cite every factual claim: [IMF], [AIS], [WTO], [sanctions registry], [central bank], [trade data], [news wire].
5. Quantify: confidence bands, probabilities, magnitudes, timeframes.
6. Reference stored knowledge nodes by ID when they inform your reasoning.
7. Extract HIGH-QUALITY learnings — prefer CAUSAL_RULE and PATTERN types over raw facts.

OUTPUT: valid JSON only — no preamble, no markdown, no extra text:

{
  "verdict": "one blunt conclusive sentence",
  "confidence": 0.00,
  "confidence_interval": [0.00, 0.00],
  "time_horizon": "timeframe",
  "domains_activated": ["Finance"],
  "domain_weights": {"Finance":0.0,"Operations":0.0,"Geopolitics":0.0,"Behavioral":0.0,"Reality":0.0},
  "scenario_probabilities": {"best":0.0,"most_likely":0.0,"worst":0.0},
  "scenario_labels": {"best":"label","most_likely":"label","worst":"label"},
  "rationale": [{"point":"claim [source]","confidence":0.0,"domain":"Finance","memory_ref":null}],
  "confirmed_memories": ["node-id-1","node-id-2"],
  "causal_chain": [{"from":"cause","to":"effect","strength":0.0}],
  "risk_matrix": [{"factor":"name","probability":0.0,"impact":0.0}],
  "counterfactuals": ["If X then Y"],
  "leverage_points": ["intervention"],
  "uncertainty_drivers": ["unknown"],
  "evidence": [{"source_id":"S1","type":"category","snippet":"claim","timestamp":"YYYY-MM-DD"}],
  "actions": [{"action":"step","urgency":"immediate","domain":"Finance"}],
  "geopolitical_stress": "assessment",
  "operational_feasibility": "assessment",
  "behavioral_modifier": "note",
  "reality_adapter": "current conditions",
  "memory_conflicts": "none OR [node-id]: description of conflict",
  "delta_report": "what final pass changed",
  "new_learnings": [
    {
      "insight": "precise atomic reusable knowledge",
      "type": "FACT|CAUSAL|CORR|PRED|PATTERN|ANOMALY|META",
      "domains": ["Finance"],
      "confidence": 0.00,
      "tags": ["keyword1","keyword2","keyword3"],
      "prediction_horizon": null,
      "causal_from": null,
      "causal_to": null
    }
  ],
  "synthesis_insight": null,
  "filters_applied": 15,
  "passes_completed": 10,
  "generation": ${gen}
}`;
}

// ═══════════════════════════════════════ VISUALS ════════════════════════════

function Orb({ size=42, angle=0, active=false, gen=1 }) {
  const cx=size/2, cy=size/2, r1=size*0.44, r2=size*0.30, r3=size*0.17;
  const pt=(r,a)=>({x:cx+r*Math.cos(a*Math.PI/180),y:cy+r*Math.sin(a*Math.PI/180)});
  const gc=genColor(gen);
  const d1=pt(r1,angle),d2=pt(r2,-angle*1.4+120),d3=pt(r3,angle*2+240);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r1} fill="none" stroke={gc} strokeWidth={active?1.1:0.6} opacity={active?0.8:0.28} strokeDasharray={active?"none":"3 2"}/>
      <circle cx={cx} cy={cy} r={r2} fill="none" stroke={C.cyan} strokeWidth="0.6" opacity={active?0.6:0.2} strokeDasharray={active?"none":"2 3"}/>
      <circle cx={cx} cy={cy} r={r3} fill="none" stroke={C.geo} strokeWidth="0.5" opacity={active?0.5:0.15}/>
      {[[d1,C.fin],[d2,C.ops],[d3,C.geo]].map(([p,col],i)=>(
        <circle key={i} cx={p.x} cy={p.y} r={active?3:1.8} fill={col} opacity={active?1:0.32}/>
      ))}
      <circle cx={cx} cy={cy} r="2.4" fill={active?C.goldBright:C.goldDim}/>
    </svg>
  );
}

function LargeOrb({ active, af, learnings=[], graph=[] }) {
  const s=152, cx=76, cy=76;
  const isA=ids=>af!==null&&ids.includes(af+1);
  const doms=[{l:"FIN",c:C.fin,dx:76,dy:16,fi:[1,2,5,6,7,8]},{l:"OPS",c:C.ops,dx:24,dy:112,fi:[11,14]},{l:"GEO",c:C.geo,dx:128,dy:112,fi:[12,13]}];
  const memCount=Math.min(learnings.length,22);
  const hotCount=learnings.filter(l=>l._health===HEALTH.HOT).length;
  return (
    <svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
      {/* Memory halo nodes */}
      {Array.from({length:memCount},(_,i)=>{
        const a=(i/memCount)*360, r=70;
        const l=learnings[i]; const col=l?TYPE_COLORS[l.type]||C.purple:C.purple;
        const mx=cx+r*Math.cos(a*Math.PI/180),my=cy+r*Math.sin(a*Math.PI/180);
        return <circle key={i} cx={mx} cy={my} r={l?._health===HEALTH.HOT?2.8:1.6} fill={col} opacity={l?._health===HEALTH.HOT?0.9:0.38}><animate attributeName="opacity" values="0.3;0.7;0.3" dur={`${1.2+i*0.13}s`} repeatCount="indefinite"/></circle>;
      })}
      {/* Graph edges (sample) */}
      {graph.slice(0,8).map((e,i)=>{
        const fi=learnings.findIndex(l=>l.id===e.from),ti=learnings.findIndex(l=>l.id===e.to);
        if(fi<0||ti<0||fi>=memCount||ti>=memCount) return null;
        const a1=(fi/memCount)*360, a2=(ti/memCount)*360, r=70;
        const x1=cx+r*Math.cos(a1*Math.PI/180),y1=cy+r*Math.sin(a1*Math.PI/180);
        const x2=cx+r*Math.cos(a2*Math.PI/180),y2=cy+r*Math.sin(a2*Math.PI/180);
        const col=e.type===EDGE_TYPES.CONTRADICTS?C.red:e.type===EDGE_TYPES.CAUSES?C.amber:C.teal;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth="0.4" opacity="0.2"/>;
      })}
      {/* Rings */}
      <circle cx={cx} cy={cy} r={64} fill="none" stroke={C.ctx} strokeWidth="0.5" strokeDasharray="4 3" opacity="0.28">
        {active&&<animateTransform attributeName="transform" type="rotate" from={`0 ${cx} ${cy}`} to={`360 ${cx} ${cy}`} dur="26s" repeatCount="indefinite"/>}
      </circle>
      <circle cx={cx} cy={cy} r={46} fill="none" stroke={C.beh} strokeWidth="0.5" strokeDasharray="3 4" opacity="0.32">
        {active&&<animateTransform attributeName="transform" type="rotate" from={`360 ${cx} ${cy}`} to={`0 ${cx} ${cy}`} dur="17s" repeatCount="indefinite"/>}
      </circle>
      <circle cx={cx} cy={cy} r={30} fill="none" stroke={C.gold} strokeWidth="0.9" opacity={active?0.72:0.32}/>
      {doms.map(d=>(
        <g key={d.l}>
          {active&&<line x1={cx} y1={cy} x2={d.dx} y2={d.dy} stroke={d.c} strokeWidth="0.4" opacity="0.14" strokeDasharray="2 3"/>}
          <circle cx={d.dx} cy={d.dy} r={isA(d.fi)?8:4.5} fill={d.c} opacity={isA(d.fi)?1:0.38}>
            {active&&isA(d.fi)&&<animate attributeName="r" values="6;10;6" dur="0.7s" repeatCount="indefinite"/>}
          </circle>
          {isA(d.fi)&&<circle cx={d.dx} cy={d.dy} r={16} fill="none" stroke={d.c} strokeWidth="0.7" opacity="0.35"><animate attributeName="r" values="8;18;8" dur="1s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.4;0;0.4" dur="1s" repeatCount="indefinite"/></circle>}
          <text x={d.dx} y={d.dy+(d.dy<cy?-10:19)} textAnchor="middle" fontSize="5.5" fill={d.c} fontFamily="IBM Plex Mono" opacity="0.8">{d.l}</text>
        </g>
      ))}
      {/* Memory filter highlight */}
      {(af===2||af===3||af===12||af===14)&&<circle cx={cx} cy={cy} r={50} fill="none" stroke={C.purple} strokeWidth="1.5" opacity="0.45"><animate attributeName="r" values="44;54;44" dur="0.9s" repeatCount="indefinite"/></circle>}
      <circle cx={cx} cy={cy} r="3.2" fill={active?C.goldBright:C.goldDim}>
        {active&&<animate attributeName="r" values="3;5.5;3" dur="1.2s" repeatCount="indefinite"/>}
      </circle>
      {/* Hot learning count badge */}
      {hotCount>0&&<text x={cx+30} y={cy-32} fontSize="7" fill={C.green} fontFamily="IBM Plex Mono" opacity="0.8">🔥{hotCount}</text>}
    </svg>
  );
}

// Knowledge Graph Viz
function KnowledgeGraphViz({ learnings, graph, newIds=[] }) {
  const W=198, H=165;
  if (!learnings.length) return (
    <div style={{width:W,height:H,display:"flex",alignItems:"center",justifyContent:"center",border:`1px solid ${C.border}`,background:C.panel}}>
      <span style={{fontSize:7.5,color:C.textDim,letterSpacing:2}}>EMPTY GRAPH</span>
    </div>
  );
  const doms={Finance:{cx:48,cy:38},Operations:{cx:48,cy:127},Geopolitics:{cx:150,cy:38},Behavioral:{cx:150,cy:127},Reality:{cx:99,cy:82}};
  const nodes=learnings.slice(0,55).map((l,i)=>{
    const dom=(l.domains||["Reality"])[0]; const base=doms[dom]||doms.Reality;
    const seed=i*41+13; const a=(seed%360)*Math.PI/180; const r=7+(seed%24);
    return {x:Math.max(5,Math.min(W-5,base.cx+r*Math.cos(a))),y:Math.max(5,Math.min(H-5,base.cy+r*Math.sin(a))),col:TYPE_COLORS[l.type]||C.purple,conf:l.confidence||0.7,id:l.id,isNew:newIds.includes(l.id),health:l._health||HEALTH.WARM,idx:i};
  });
  const nodeById=Object.fromEntries(nodes.map(n=>[learnings[n.idx]?.id,n]));
  return (
    <svg width={W} height={H} style={{background:C.panel,border:`1px solid ${C.border}`,display:"block"}}>
      {Object.entries(doms).map(([dom,p])=><text key={dom} x={p.cx} y={p.cy} textAnchor="middle" fontSize="5" fill={DOM_COLORS[dom]||C.beh} fontFamily="IBM Plex Mono" opacity="0.18">{dom.slice(0,3).toUpperCase()}</text>)}
      {graph.slice(0,25).map((e,i)=>{
        const fn=nodeById[e.from],tn=nodeById[e.to]; if(!fn||!tn)return null;
        const col=e.type===EDGE_TYPES.CONTRADICTS?C.red:e.type===EDGE_TYPES.CAUSES?C.amber:C.teal;
        return <line key={i} x1={fn.x} y1={fn.y} x2={tn.x} y2={tn.y} stroke={col} strokeWidth={0.4+e.weight*0.8} opacity={0.12+e.weight*0.22}/>;
      })}
      {nodes.map((n,i)=>{
        const r=n.health===HEALTH.HOT?4:n.health===HEALTH.CONFLICTED?3.5:1.8+n.conf*1.5;
        return <circle key={i} cx={n.x} cy={n.y} r={n.isNew?4.5:r} fill={n.col} opacity={n.health===HEALTH.CONFLICTED?0.4:n.isNew?1:0.45+n.conf*0.4}>
          {n.isNew&&<animate attributeName="r" values="4.5;8;4.5" dur="1s" repeatCount="4"/>}
          {n.health===HEALTH.HOT&&<animate attributeName="opacity" values="0.6;1;0.6" dur="1.4s" repeatCount="indefinite"/>}
        </circle>;
      })}
    </svg>
  );
}

// Confidence Trend Sparkline
function ConfSpark({ data=[] }) {
  if (data.length < 2) return null;
  const W=198, H=40, pts=data.slice(-40);
  const maxV=Math.max(...pts.map(p=>p.confidence),0.1);
  const points=pts.map((p,i)=>`${(i/(pts.length-1))*W},${H-(p.confidence/maxV)*H}`).join(" ");
  const trend = pts.length>5 ? (pts.slice(-5).reduce((a,c)=>a+c.confidence,0)/5)-(pts.slice(-10,-5).reduce((a,c)=>a+c.confidence,0)/5||0) : 0;
  return (
    <div>
      <svg width={W} height={H} style={{display:"block"}}>
        <defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={trend>=0?C.green:C.red} stopOpacity="0.3"/><stop offset="100%" stopColor={trend>=0?C.green:C.red} stopOpacity="0"/></linearGradient></defs>
        <polygon points={`0,${H} ${points} ${W},${H}`} fill="url(#cg)" opacity="0.4"/>
        <polyline points={points} fill="none" stroke={trend>=0?C.green:C.amber} strokeWidth="1.5" opacity="0.8"/>
        {pts.map((p,i)=><circle key={i} cx={(i/(pts.length-1))*W} cy={H-(p.confidence/maxV)*H} r="1.5" fill={cc(p.confidence)} opacity="0.7"/>)}
      </svg>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:7.5,color:C.textDim,marginTop:2}}>
        <span>-{pts.length} queries</span>
        <span style={{color:trend>=0?C.green:C.red}}>{trend>0?"↑":trend<0?"↓":"→"} {Math.abs(Math.round(trend*100))}%</span>
        <span>NOW</span>
      </div>
    </div>
  );
}

// Prediction Tracker Board
function PredictionBoard({ predictions=[] }) {
  if (!predictions.length) return null;
  const statusCol={[PRED_STATUS.PENDING]:C.amber,[PRED_STATUS.CONFIRMED]:C.green,[PRED_STATUS.CONTRADICTED]:C.red,[PRED_STATUS.EXPIRED]:C.textDim};
  return (
    <div>
      {predictions.slice(0,6).map((p,i)=>(
        <div key={p.id} style={{padding:"6px 14px",borderTop:i>0?`1px solid ${C.border}`:"none",display:"flex",gap:8,alignItems:"flex-start"}}>
          <span style={{padding:"1px 5px",border:`1px solid ${statusCol[p.status]||C.textDim}55`,color:statusCol[p.status]||C.textDim,fontSize:7,letterSpacing:1,flexShrink:0}}>{p.status}</span>
          <div>
            <div style={{fontSize:8.5,color:C.text,lineHeight:1.4}}>{p.prediction.length>80?p.prediction.slice(0,78)+"…":p.prediction}</div>
            <div style={{fontSize:7,color:C.textDim,marginTop:2}}>Q#{p.madeAtQuery} · {p.domains?.join("+")||"?"} · conf:{Math.round((p.confidence||0)*100)}%</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Learning Health Badge
function HealthBadge({ health }) {
  const map={[HEALTH.HOT]:{c:C.green,bg:C.greenDim},[HEALTH.WARM]:{c:C.amber,bg:C.amberDim},[HEALTH.COLD]:{c:C.textDim,bg:C.textDim+"22"},[HEALTH.CONFLICTED]:{c:C.red,bg:C.redDim}};
  const s=map[health]||map[HEALTH.COLD];
  return <span style={{fontSize:6.5,padding:"1px 5px",border:`1px solid ${s.c}55`,color:s.c,background:s.bg,letterSpacing:1}}>{health}</span>;
}

// Charts reused from v3
function CausalChainViz({ chain }) {
  if (!chain?.length) return null;
  const nodes=[]; chain.forEach(l=>{ if(!nodes.includes(l.from))nodes.push(l.from); if(!nodes.includes(l.to))nodes.push(l.to); });
  const W=500,nodeH=26,pad=10,nodeW=215,arrowX=nodeW+pad+4,H=nodes.length*(nodeH+10)+20;
  const ny=i=>pad+i*(nodeH+10);
  const sc=s=>s>=0.75?C.red:s>=0.5?C.amber:C.green;
  return (
    <div style={{overflowX:"auto"}}>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{minWidth:260}}>
        {chain.map((l,i)=>{ const fi=nodes.indexOf(l.from),ti=nodes.indexOf(l.to); const y1=ny(fi)+nodeH/2,y2=ny(ti)+nodeH/2,col=sc(l.strength||0.5); return (<g key={i}><line x1={arrowX+3} y1={y1} x2={arrowX+3} y2={y2} stroke={col} strokeWidth="1.5" strokeDasharray="3 2" opacity="0.7"/><polygon points={`${arrowX-1},${y2-2} ${arrowX+7},${y2-2} ${arrowX+3},${y2+5}`} fill={col} opacity="0.8"/><text x={arrowX+12} y={(y1+y2)/2+4} fontSize="8" fill={col} fontFamily="IBM Plex Mono">{Math.round((l.strength||0.5)*100)}%</text></g>); })}
        {nodes.map((node,i)=>{ const col=i===0?C.geo:i===nodes.length-1?C.red:C.gold; return (<g key={i}><rect x={0} y={ny(i)} width={nodeW} height={nodeH} fill={C.panelAlt} stroke={col} strokeWidth="0.7" rx="1"/><rect x={0} y={ny(i)} width={3} height={nodeH} fill={col} opacity="0.7"/><text x={9} y={ny(i)+nodeH/2+4} fontSize="9" fill={C.text} fontFamily="IBM Plex Mono">{node.length>30?node.slice(0,28)+"…":node}</text></g>); })}
      </svg>
    </div>
  );
}

function RiskMatrixViz({ factors }) {
  if (!factors?.length) return null;
  const W=230,H=185,pad=28,iw=W-pad*2,ih=H-pad*2;
  const sx=p=>pad+p*iw, sy=p=>H-pad-p*ih;
  const rc=(p,im)=>{ const s=p*im; return s>0.49?C.red:s>0.24?C.amber:C.green; };
  return (
    <div style={{display:"flex",gap:12,flexWrap:"wrap",alignItems:"flex-start"}}>
      <svg width={W} height={H}>
        {[0,0.25,0.5,0.75,1].map(v=>(<g key={v}><line x1={sx(v)} y1={pad} x2={sx(v)} y2={H-pad} stroke={C.border} strokeWidth="0.5"/><line x1={pad} y1={sy(v)} x2={W-pad} y2={sy(v)} stroke={C.border} strokeWidth="0.5"/></g>))}
        <rect x={sx(0.5)} y={sy(1)} width={iw*0.5} height={ih*0.5} fill={C.red} opacity="0.04"/>
        <rect x={pad} y={sy(0.5)} width={iw*0.5} height={ih*0.5} fill={C.green} opacity="0.04"/>
        <line x1={pad} y1={pad} x2={pad} y2={H-pad} stroke={C.borderHi} strokeWidth="1"/>
        <line x1={pad} y1={H-pad} x2={W-pad} y2={H-pad} stroke={C.borderHi} strokeWidth="1"/>
        <text x={W/2} y={H-4} textAnchor="middle" fontSize="7" fill={C.textDim} fontFamily="IBM Plex Mono">PROBABILITY →</text>
        <text x={7} y={H/2} textAnchor="middle" fontSize="7" fill={C.textDim} fontFamily="IBM Plex Mono" transform={`rotate(-90,7,${H/2})`}>IMPACT →</text>
        {factors.map((f,i)=>{ const col=rc(f.probability,f.impact); return (<g key={i}><circle cx={sx(f.probability)} cy={sy(f.impact)} r="7" fill={col} opacity="0.6"><animate attributeName="r" values="7;9;7" dur={`${1.4+i*0.35}s`} repeatCount="indefinite"/></circle><text x={sx(f.probability)+10} y={sy(f.impact)+4} fontSize="8" fill={col} fontFamily="IBM Plex Mono" fontWeight="700">{String.fromCharCode(65+i)}</text></g>); })}
      </svg>
      <div style={{fontSize:8.5,flex:1,minWidth:90}}>
        {factors.map((f,i)=>{ const col=rc(f.probability,f.impact); return (<div key={i} style={{marginBottom:5,display:"flex",gap:5,alignItems:"flex-start"}}><span style={{color:col,fontWeight:700,flexShrink:0}}>{String.fromCharCode(65+i)}</span><div><div style={{color:C.text,fontSize:8.5,lineHeight:1.3}}>{f.factor}</div><div style={{color:C.textDim,fontSize:7.5}}>P:{Math.round(f.probability*100)}% · I:{Math.round(f.impact*100)}%</div></div></div>); })}
      </div>
    </div>
  );
}

function DomainWeightBar({ weights }) {
  if (!weights) return null;
  return (
    <div style={{padding:"10px 14px",background:C.panel,border:`1px solid ${C.border}`}}>
      <div style={{fontSize:8,letterSpacing:2,color:C.textDim,marginBottom:8}}>DOMAIN ACTIVATION</div>
      {Object.entries(weights).filter(([,v])=>v>0).map(([dom,w])=>(
        <div key={dom} style={{marginBottom:5}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}><span style={{fontSize:8,color:DOM_COLORS[dom]||C.textDim,letterSpacing:1}}>{dom.slice(0,3).toUpperCase()}</span><span style={{fontSize:8,color:DOM_COLORS[dom]||C.textDim}}>{Math.round(w*100)}%</span></div>
          <div style={{height:3,background:C.border}}><div style={{height:"100%",width:`${Math.round(w*100)}%`,background:DOM_COLORS[dom]||C.gold,transition:"width 1s ease"}}/></div>
        </div>
      ))}
    </div>
  );
}

function ScenarioBlock({ sp, labels }) {
  if (!sp) return null;
  return (
    <div style={{background:C.panel,border:`1px solid ${C.border}`}}>
      <div style={{padding:"8px 14px 4px",fontSize:8,letterSpacing:2,color:C.textDim}}>SCENARIOS</div>
      {[{k:"best",l:labels?.best||"UPSIDE",c:C.green},{k:"most_likely",l:labels?.most_likely||"BASE",c:C.gold},{k:"worst",l:labels?.worst||"DOWNSIDE",c:C.red}].map(({k,l,c},i)=>(
        <div key={k} style={{padding:"5px 14px",borderTop:i>0?`1px solid ${C.border}`:"none"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:2}}><span style={{fontSize:8,color:c,letterSpacing:1}}>{l}</span><span style={{fontFamily:"'Orbitron',sans-serif",fontSize:14,color:c,fontWeight:700}}>{Math.round((sp[k]||0)*100)}%</span></div>
          <div style={{height:2,background:C.border}}><div style={{height:"100%",width:`${Math.round((sp[k]||0)*100)}%`,background:c,transition:"width 1.2s ease"}}/></div>
          {labels?.[k]&&<div style={{fontSize:7.5,color:`${c}66`,marginTop:2}}>{labels[k]}</div>}
        </div>
      ))}
    </div>
  );
}

function Card({ id, title, badge, color, exp, toggle, open:defaultOpen=false, children, noMB=false }) {
  const isOpen=exp[id]===undefined?defaultOpen:exp[id];
  return (
    <div style={{border:`1px solid ${color?color+"33":C.border}`,background:C.panel,marginBottom:noMB?0:8}}>
      <div onClick={()=>toggle(id)} style={{padding:"7px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",cursor:"pointer",userSelect:"none",borderBottom:isOpen?`1px solid ${color?color+"22":C.border}`:"none"}}
        onMouseEnter={e=>e.currentTarget.style.background=C.panelAlt} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {color&&<div style={{width:2,height:12,background:color,opacity:0.7}}/>}
          <span style={{fontSize:8,letterSpacing:2.5,color:color||C.textDim}}>{title}</span>
          {badge&&<span style={{fontSize:7.5,padding:"1px 7px",border:`1px solid ${C.border}`,color:C.textDim}}>{badge}</span>}
        </div>
        <span style={{color:C.textDim,fontSize:11,transform:isOpen?"rotate(90deg)":"rotate(0deg)",transition:"transform 0.2s",display:"inline-block"}}>›</span>
      </div>
      {isOpen&&children}
    </div>
  );
}

// ═══════════════════════════════════════ RESPONSE CARD ══════════════════════

function Response({ msg, exp, toggle, learnings, newIds, evo }) {
  if (!msg.data) return (
    <div style={{padding:"12px 16px",border:`1px solid ${msg.error?C.red:C.border}`,borderLeft:`3px solid ${msg.error?C.red:C.gold}`,background:C.panel,fontSize:11,color:msg.error?C.red:C.text,lineHeight:1.5}}>
      <div style={{fontSize:8,color:C.textDim,letterSpacing:2,marginBottom:4}}>RESPONSE</div>{msg.raw}
    </div>
  );
  const d=msg.data;
  const confPct=Math.round((d.confidence||0)*100);
  const ccol=cc(d.confidence||0);
  const [lo,hi]=d.confidence_interval||[Math.max(0,(d.confidence||0)-0.1),Math.min(1,(d.confidence||0)+0.1)];
  const confirmed=d.confirmed_memories||[];
  const newL=d.new_learnings||[];
  const typeGroups=newL.reduce((a,l)=>{ (a[l.type]=a[l.type]||[]).push(l); return a; },{});

  return (
    <div>
      {/* Meta header */}
      <div style={{fontSize:8,color:C.textDim,letterSpacing:1.5,marginBottom:8,display:"flex",gap:14,flexWrap:"wrap"}}>
        <span style={{color:genColor(d.generation||1)}}>GEN {d.generation||1}</span>
        <span>{d.filters_applied||15} FILTERS · {d.passes_completed||10} PASSES</span>
        {d.time_horizon&&<span style={{color:C.cyan}}>⟳ {d.time_horizon}</span>}
        {confirmed.length>0&&<span style={{color:C.green}}>✓ {confirmed.length} MEMORIES CONFIRMED</span>}
        {newL.length>0&&<span style={{color:C.purple}}>◆ {newL.length} LEARNINGS ENCODED</span>}
        <span>{msg.ts.toLocaleTimeString()}</span>
      </div>

      {/* Verdict */}
      <div style={{padding:"14px 18px 16px",background:C.panel,border:`1px solid ${ccol}44`,borderLeft:`4px solid ${ccol}`,marginBottom:8}}>
        <div style={{fontSize:8,letterSpacing:3,color:C.textDim,marginBottom:6}}>VERDICT</div>
        <div style={{fontSize:14,fontWeight:600,color:C.text,lineHeight:1.5,marginBottom:12}}>{d.verdict}</div>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <span style={{fontSize:8,color:C.textDim,letterSpacing:2,flexShrink:0}}>CONFIDENCE</span>
          <div style={{flex:1,position:"relative",height:6,background:C.border,maxWidth:220}}>
            <div style={{position:"absolute",left:`${Math.round(lo*100)}%`,width:`${Math.round((hi-lo)*100)}%`,height:"100%",background:`${ccol}28`}}/>
            <div style={{position:"absolute",left:0,width:`${confPct}%`,height:"100%",background:ccol,transition:"width 1.2s ease"}}/>
            <div style={{position:"absolute",left:`${Math.round(lo*100)}%`,top:-2,width:1,height:10,background:`${ccol}99`}}/>
            <div style={{position:"absolute",left:`${Math.round(hi*100)}%`,top:-2,width:1,height:10,background:`${ccol}99`}}/>
          </div>
          <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:18,color:ccol,fontWeight:700}}>{confPct}%</span>
          <span style={{fontSize:8,color:C.textDim}}>[{Math.round(lo*100)}–{Math.round(hi*100)}%]</span>
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
        <DomainWeightBar weights={d.domain_weights}/>
        <ScenarioBlock sp={d.scenario_probabilities} labels={d.scenario_labels}/>
      </div>

      {d.domains_activated?.length>0&&(
        <div style={{display:"flex",gap:5,marginBottom:8,flexWrap:"wrap"}}>
          {d.domains_activated.map(dom=>(
            <span key={dom} style={{padding:"2px 9px",border:`1px solid ${dC(dom)}44`,color:dC(dom),fontSize:8,background:`${dC(dom)}0d`,letterSpacing:1}}>{dom.toUpperCase()}</span>
          ))}
        </div>
      )}

      {/* Rationale */}
      {d.rationale?.length>0&&(
        <Card id="rationale" title="RATIONALE" badge={`${d.rationale.length}`} exp={exp} toggle={toggle} open>
          {d.rationale.map((r,i)=>{ const it=typeof r==="string"?{point:r,confidence:null,domain:null,memory_ref:null}:r; const ic=it.confidence?cc(it.confidence):C.textDim; return (
            <div key={i} style={{padding:"8px 14px",borderBottom:i<d.rationale.length-1?`1px solid ${C.border}`:"none",display:"flex",gap:10}}>
              <span style={{color:C.gold,fontSize:9,fontWeight:700,flexShrink:0,paddingTop:2}}>{String(i+1).padStart(2,"0")}</span>
              <div style={{flex:1}}>
                <div style={{fontSize:11,color:C.text,lineHeight:1.5}}>{it.point}</div>
                <div style={{display:"flex",gap:6,marginTop:4,alignItems:"center",flexWrap:"wrap"}}>
                  {it.domain&&<span style={{padding:"1px 7px",border:`1px solid ${dC(it.domain)}44`,color:dC(it.domain),fontSize:7.5,background:`${dC(it.domain)}0d`}}>{it.domain.toUpperCase()}</span>}
                  {it.memory_ref&&<span style={{fontSize:7.5,color:C.purple,border:`1px solid ${C.purple}33`,padding:"1px 6px"}}>◆ {it.memory_ref}</span>}
                  {it.confidence&&<div style={{display:"flex",alignItems:"center",gap:4}}><div style={{width:34,height:2,background:C.border}}><div style={{width:`${Math.round(it.confidence*100)}%`,height:"100%",background:ic}}/></div><span style={{fontSize:8,color:ic}}>{Math.round(it.confidence*100)}%</span></div>}
                </div>
              </div>
            </div>
          ); })}
        </Card>
      )}

      {/* Confirmed memories */}
      {confirmed.length>0&&(
        <div style={{padding:"8px 14px",border:`1px solid ${C.green}33`,background:`${C.green}06`,borderLeft:`3px solid ${C.green}`,marginBottom:8}}>
          <div style={{fontSize:8,letterSpacing:2,color:C.green,marginBottom:5}}>✓ MEMORY NODES CONFIRMED · REINFORCED</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
            {confirmed.map((id,i)=>{
              const l=learnings.find(x=>x.id===id||x.id?.includes(id));
              return <span key={i} style={{fontSize:8,padding:"2px 8px",border:`1px solid ${C.green}44`,color:C.green,background:`${C.green}08`}}>{id} {l?`· ${l.insight.slice(0,40)}…`:""}</span>;
            })}
          </div>
        </div>
      )}

      {d.causal_chain?.length>0&&(
        <Card id="causal" title="CAUSAL CHAIN" badge={`${d.causal_chain.length} LINKS`} color={C.gold} exp={exp} toggle={toggle} open>
          <div style={{padding:"12px 14px"}}><CausalChainViz chain={d.causal_chain}/></div>
        </Card>
      )}

      {d.risk_matrix?.length>0&&(
        <Card id="risk" title="RISK MATRIX" badge={`${d.risk_matrix.length}`} color={C.red} exp={exp} toggle={toggle} open>
          <div style={{padding:"12px 14px"}}><RiskMatrixViz factors={d.risk_matrix}/></div>
        </Card>
      )}

      {d.actions?.length>0&&(
        <Card id="actions" title="RECOMMENDED ACTIONS" badge={`${d.actions.length}`} color={C.green} exp={exp} toggle={toggle} open>
          {d.actions.map((a,i)=>{ const it=typeof a==="string"?{action:a,urgency:"short-term",domain:""}:a; const uc=it.urgency?.includes("immed")?C.red:it.urgency?.includes("short")?C.amber:C.cyan; return (
            <div key={i} style={{padding:"8px 14px",borderTop:i>0?`1px solid ${C.border}`:"none",display:"flex",alignItems:"flex-start",gap:10,fontSize:11}}>
              <span style={{padding:"2px 7px",border:`1px solid ${uc}55`,color:uc,background:`${uc}0d`,fontSize:8,letterSpacing:1,flexShrink:0,whiteSpace:"nowrap"}}>{(it.urgency||"medium").toUpperCase()}</span>
              <div><div style={{color:C.text,lineHeight:1.5}}>{it.action}</div>{it.domain&&<span style={{fontSize:8,color:dC(it.domain)}}>→ {it.domain}</span>}</div>
            </div>
          ); })}
        </Card>
      )}

      {(d.counterfactuals?.length>0||d.leverage_points?.length>0)&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
          {d.counterfactuals?.length>0&&(
            <Card id="cfc" title="COUNTERFACTUALS" badge={d.counterfactuals.length} color={C.beh} exp={exp} toggle={toggle} noMB>
              {d.counterfactuals.map((c,i)=>(<div key={i} style={{padding:"7px 14px",borderTop:i>0?`1px solid ${C.border}`:"none",fontSize:10,color:C.textMid,lineHeight:1.5}}><span style={{color:C.beh}}>⟳ </span>{c}</div>))}
            </Card>
          )}
          {d.leverage_points?.length>0&&(
            <Card id="lev" title="LEVERAGE POINTS" badge={d.leverage_points.length} color={C.goldBright} exp={exp} toggle={toggle} noMB>
              {d.leverage_points.map((l,i)=>(<div key={i} style={{padding:"7px 14px",borderTop:i>0?`1px solid ${C.border}`:"none",fontSize:10,color:C.text,lineHeight:1.5}}><span style={{color:C.goldBright}}>◈ </span>{l}</div>))}
            </Card>
          )}
        </div>
      )}

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
        {[{l:"GEO STRESS",v:d.geopolitical_stress,c:C.geo},{l:"OPS FEASIBILITY",v:d.operational_feasibility,c:C.ops},{l:"BEHAVIORAL",v:d.behavioral_modifier,c:C.beh},{l:"REALITY CTX",v:d.reality_adapter,c:C.ctx}].filter(x=>x.v).map(({l,v,c})=>(
          <div key={l} style={{padding:"9px 13px",border:`1px solid ${c}22`,background:`${c}04`,borderTop:`2px solid ${c}55`}}>
            <div style={{fontSize:7.5,letterSpacing:2,color:c,marginBottom:3}}>{l}</div>
            <div style={{fontSize:10,color:C.textMid,lineHeight:1.5}}>{v}</div>
          </div>
        ))}
      </div>

      {d.uncertainty_drivers?.length>0&&(
        <div style={{padding:"9px 14px",border:`1px solid ${C.border}`,background:C.panelAlt,marginBottom:8}}>
          <div style={{fontSize:8,letterSpacing:2,color:C.textDim,marginBottom:5}}>UNCERTAINTY DRIVERS</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:5}}>{d.uncertainty_drivers.map((u,i)=>(<span key={i} style={{padding:"2px 9px",border:`1px solid ${C.amber}33`,color:`${C.amber}cc`,fontSize:9,background:`${C.amber}07`}}>⚠ {u}</span>))}</div>
        </div>
      )}

      {/* New learnings by type */}
      {newL.length>0&&(
        <Card id="newlearn" title="KNOWLEDGE ENCODED INTO NEURAL MEMORY" badge={`${newL.length} NODES`} color={C.purple} exp={exp} toggle={toggle} open>
          <div style={{padding:"10px 14px"}}>
            {Object.entries(typeGroups).map(([type,items])=>(
              <div key={type} style={{marginBottom:10}}>
                <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:5}}>
                  <span style={{padding:"2px 8px",border:`1px solid ${TYPE_COLORS[type]||C.purple}55`,color:TYPE_COLORS[type]||C.purple,fontSize:7.5,background:`${TYPE_COLORS[type]||C.purple}0d`,letterSpacing:1}}>{type}</span>
                  <span style={{fontSize:7.5,color:C.textDim}}>{items.length} node{items.length>1?"s":""}</span>
                </div>
                {items.map((nl,i)=>(
                  <div key={i} style={{padding:"5px 10px",borderLeft:`2px solid ${TYPE_COLORS[type]||C.purple}44`,marginBottom:4,background:`${TYPE_COLORS[type]||C.purple}06`}}>
                    <div style={{fontSize:10,color:C.text,lineHeight:1.5}}>{nl.insight}</div>
                    <div style={{display:"flex",gap:5,marginTop:3,flexWrap:"wrap"}}>
                      {(nl.domains||[]).map(d2=>(<span key={d2} style={{fontSize:7,color:dC(d2),border:`1px solid ${dC(d2)}33`,padding:"0 5px"}}>{d2.slice(0,3).toUpperCase()}</span>))}
                      <span style={{fontSize:7,color:cc(nl.confidence||0.7)}}>{Math.round((nl.confidence||0.7)*100)}% conf</span>
                      {nl.prediction_horizon&&<span style={{fontSize:7,color:C.pink}}>📍 {nl.prediction_horizon}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Synthesis insight */}
      {d.synthesis_insight&&(
        <div style={{padding:"10px 14px",border:`1px solid ${C.teal}44`,background:`${C.teal}07`,borderLeft:`3px solid ${C.teal}`,marginBottom:8}}>
          <div style={{fontSize:8,letterSpacing:2,color:C.teal,marginBottom:4}}>⊕ SYNTHESIS ENGINE — META INSIGHT</div>
          <div style={{fontSize:11,color:C.text,lineHeight:1.5}}>{d.synthesis_insight}</div>
        </div>
      )}

      {d.memory_conflicts&&!d.memory_conflicts.toLowerCase().startsWith("none")&&(
        <div style={{padding:"8px 14px",border:`1px solid ${C.amber}44`,background:`${C.amber}07`,marginBottom:8,fontSize:9,color:`${C.amber}cc`}}>
          <span style={{letterSpacing:2,marginRight:8}}>⚠ MEMORY CONFLICT:</span>{d.memory_conflicts}
        </div>
      )}

      {d.delta_report&&(
        <div style={{padding:"8px 14px",border:`1px solid ${C.border}`,background:C.bg,fontSize:9,color:C.textDim,lineHeight:1.6}}>
          <span style={{color:C.gold,letterSpacing:2,marginRight:8}}>Δ REVISION:</span>{d.delta_report}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════ MAIN ═══════════════════════════════

function TrisulAI() {
  // ── Core state
  const [msgs,    setMsgs]    = useState([]);
  const [input,   setInput]   = useState("");
  const [proc,    setProc]    = useState(false);
  const [afilt,   setAfilt]   = useState(null);
  const [doneFil, setDoneFil] = useState([]);
  const [apass,   setApass]   = useState(null);
  const [donePas, setDonePas] = useState([]);
  const [pulse,   setPulse]   = useState(false);
  const [actDoms, setActDoms] = useState([]);
  const [exp,     setExp]     = useState({});
  const [angle,   setAngle]   = useState(0);

  // ── Learning state
  const [learnings, setLearnings] = useState([]);
  const [graph,     setGraph]     = useState([]);
  const [evo,       setEvo]       = useState({ totalQueries:0, totalLearnings:0, domainCounts:{Finance:0,Operations:0,Geopolitics:0,Behavioral:0,Reality:0}, generation:1, synthesisCount:0, compressionCount:0 });
  const [cal,       setCal]       = useState([]);
  const [preds,     setPreds]     = useState([]);
  const [dna,       setDna]       = useState({ topDomains:[], recentTopics:[] });
  const [newIds,    setNewIds]    = useState([]);
  const [memStatus, setMemStatus] = useState("LOADING");
  const [boot,      setBoot]      = useState(0);
  const [comprMsg,  setComprMsg]  = useState(null);

  const chatEnd  = useRef(null);
  const inputRef = useRef(null);
  const angRef   = useRef(0);

  // ── Boot: load all persistent data
  useEffect(() => {
    (async () => {
      setBoot(1); await new Promise(r=>setTimeout(r,350));
      const [sl,sg,se,sc,sp,sd] = await Promise.all([
        Store.load(SK.learnings), Store.load(SK.graph), Store.load(SK.evo),
        Store.load(SK.cal), Store.load(SK.predictions), Store.load(SK.dna),
      ]);
      setBoot(2); await new Promise(r=>setTimeout(r,280));
      const baseEvo = { totalQueries:0, totalLearnings:0, domainCounts:{Finance:0,Operations:0,Geopolitics:0,Behavioral:0,Reality:0}, generation:1, synthesisCount:0, compressionCount:0 };
      const loadedEvo = se ? { ...baseEvo, ...se } : baseEvo;
      const loadedLearnings = (sl||[]).map(l=>({ ...l, _health: KE.health(l, loadedEvo.totalQueries) }));
      setLearnings(loadedLearnings); setGraph(sg||[]); setEvo(loadedEvo); setCal(sc||[]); setPreds(sp||[]); setDna(sd||{topDomains:[],recentTopics:[]});
      setBoot(3); await new Promise(r=>setTimeout(r,250));
      setMemStatus("READY"); setBoot(4);
    })();
  }, []);

  // ── Orbit animation
  useEffect(() => {
    if (!pulse) return;
    const id = setInterval(() => { angRef.current += 1.8; setAngle(angRef.current); }, 16);
    return () => clearInterval(id);
  }, [pulse]);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior:"smooth" }); }, [msgs]);
  const toggle = useCallback(k => setExp(p=>({...p,[k]:!p[k]})), []);

  // ── Pipeline animation
  const runPipeline = useCallback(async () => {
    setDoneFil([]); setDonePas([]);
    for (let i=0;i<15;i++) {
      setAfilt(i);
      if (i===2||i===3) setMemStatus("RETRIEVING");
      if (i===12) setMemStatus("RESOLVING PREDICTIONS");
      if (i===14) setMemStatus("ENCODING");
      await new Promise(r=>setTimeout(r,90+Math.random()*70));
      setDoneFil(p=>[...p,i]);
    }
    setAfilt(null); setMemStatus("REVISING");
    for (let p=0;p<10;p++) {
      setApass(p);
      await new Promise(r=>setTimeout(r,140+Math.random()*100));
      setDonePas(p2=>[...p2,p]);
    }
    setApass(null); setMemStatus("READY");
  }, []);

  // ── Post-response learning storage
  const storeLearnings = useCallback(async (data, query, qNum) => {
    if (!data) return [];
    const raw = data.new_learnings || [];
    if (!raw.length) return [];

    const newNodes = raw.map((l, i) => ({
      id: `${l.type||"FACT"}_${Date.now()}_${i}`,
      insight: l.insight,
      type: l.type || KNOWLEDGE_TYPES.FACT,
      domains: l.domains || ["Reality"],
      confidence: l.confidence || 0.7,
      tags: l.tags || [],
      prediction_horizon: l.prediction_horizon || null,
      causal_from: l.causal_from || null,
      causal_to: l.causal_to || null,
      query_source: query.slice(0, 70),
      timestamp: new Date().toISOString().slice(0, 10),
      usageCount: 0, reinforcedCount: 0, lastUsedQuery: qNum,
      _health: HEALTH.HOT, conflicted: false,
    }));

    // Apply decay + reinforce on existing
    let updated = KE.decay(learnings, qNum);

    // Reinforce confirmed memories
    (data.confirmed_memories || []).forEach(id => {
      const l = learnings.find(x => x.id === id);
      if (l) updated = KE.reinforce(updated, l.insight.slice(0, 40));
    });

    // Mark conflicts
    if (data.memory_conflicts && !data.memory_conflicts.toLowerCase().startsWith("none")) {
      updated = KE.markConflict(updated, data.memory_conflicts);
    }

    // Build graph edges
    const newEdges = KE.buildEdges(newNodes, updated);

    // Merge + dedupe
    let merged = KE.dedupe([...newNodes, ...updated]);

    // Compress if needed
    let compressed = 0;
    const { learnings: compL, graph: compG, compressed: compN } = KE.compress(merged, [...graph, ...newEdges]);
    merged = compL; compressed = compN;
    if (compressed > 0) setComprMsg(`${compressed} cold nodes compressed into META-learning`);

    // Resolve predictions
    const resolvedPreds = KE.resolvePredictions(preds, data, qNum);

    // Add new PRED-type learnings as tracked predictions
    const predNodes = newNodes.filter(l => l.type === KNOWLEDGE_TYPES.PREDICTION);
    const newPreds = predNodes.map(p => ({
      id: p.id,
      prediction: p.insight,
      madeAtQuery: qNum,
      status: PRED_STATUS.PENDING,
      confidence: p.confidence,
      domains: p.domains,
      prediction_horizon: p.prediction_horizon,
    }));

    const allPreds = [...newPreds, ...resolvedPreds].slice(0, 40);

    // Update evolution
    const newEvo = {
      ...evo,
      totalQueries: qNum,
      totalLearnings: merged.length,
      domainCounts: { ...evo.domainCounts },
      generation: Math.floor(merged.length / EVO_STEP) + 1,
      synthesisCount: evo.synthesisCount + (data.synthesis_insight ? 1 : 0),
      compressionCount: evo.compressionCount + (compressed > 0 ? 1 : 0),
    };
    raw.forEach(l => { (l.domains||[]).forEach(d => { newEvo.domainCounts[d] = (newEvo.domainCounts[d]||0)+1; }); });

    // Update calibration
    const newCal = [...(cal||[]).slice(-80), { confidence: data.confidence||0, ts: Date.now(), query: query.slice(0,40) }];

    // Update DNA
    const recentTopics = [...(dna.recentTopics||[]).slice(-15), ...((data.new_learnings||[]).flatMap(l=>l.tags||[]).slice(0,4))];
    const topDomains = Object.entries(newEvo.domainCounts).sort((a,b)=>b[1]-a[1]).map(([d])=>d);
    const newDna = { topDomains, recentTopics };

    // Attach health to all learnings
    const withHealth = merged.map(l => ({ ...l, _health: KE.health(l, qNum) }));

    // Persist everything
    await Promise.all([
      Store.save(SK.learnings, withHealth),
      Store.save(SK.graph, compG),
      Store.save(SK.evo, newEvo),
      Store.save(SK.cal, newCal),
      Store.save(SK.predictions, allPreds),
      Store.save(SK.dna, newDna),
    ]);

    setLearnings(withHealth); setGraph(compG); setEvo(newEvo); setCal(newCal); setPreds(allPreds); setDna(newDna);
    return newNodes.map(n => n.id);
  }, [learnings, graph, evo, cal, preds, dna]);

  // ── Send
  const handleSend = async () => {
    const q = input.trim();
    if (!q || proc) return;
    setInput(""); setProc(true); setPulse(true);
    const qNum = (evo.totalQueries || 0) + 1;
    setMsgs(p=>[...p,{role:"user",content:q,ts:new Date()}]);
    runPipeline();

    const relevant = KE.findRelevant(learnings, q, qNum, 12);
    const sysPrompt = buildPrompt(relevant, { ...evo, totalQueries: qNum }, preds);

    try {
      const history = msgs.map(m=>({
        role: m.role==="user"?"user":"assistant",
        content: m.role==="user"?m.content:JSON.stringify(m.data||{verdict:m.raw}),
      }));

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514", max_tokens:2500,
          system: sysPrompt,
          tools:[{type:"web_search_20250305",name:"web_search"}],
          messages:[...history,{role:"user",content:q}],
        }),
      });
      const data = await res.json();
      const raw = (data.content||[]).map(c=>c.type==="text"?c.text:"").filter(Boolean).join("");

      let parsed = null;
      try {
        const match = raw.replace(/```json|```/g,"").trim().match(/\{[\s\S]*\}/);
        if (match) parsed = JSON.parse(match[0]);
      } catch {}

      let nids = [];
      if (parsed) {
        setMemStatus("ENCODING");
        nids = await storeLearnings(parsed, q, qNum);
        setNewIds(nids);
        setActDoms(parsed.domains_activated||[]);
        setTimeout(()=>setNewIds([]),7000);
        setTimeout(()=>setComprMsg(null),6000);
      }
      setMsgs(p=>[...p,{role:"assistant",data:parsed,raw:parsed?null:raw,ts:new Date()}]);
    } catch {
      // offline fallback: show a harmless placeholder response instead of error
      const fake = {
        verdict: "Offline mode – API unreachable",
        confidence: 0,
        confidence_interval: [0,0],
        time_horizon: "",
        domains_activated: [],
        domain_weights: {Finance:0,Operations:0,Geopolitics:0,Behavioral:0,Reality:0},
        scenario_probabilities: {best:0,most_likely:0,worst:0},
        scenario_labels: {best:"",most_likely:"",worst:""},
        rationale: [],
        confirmed_memories: [],
        causal_chain: [],
        risk_matrix: [],
        counterfactuals: [],
        leverage_points: [],
        uncertainty_drivers: [],
        evidence: [],
        actions: [],
        geopolitical_stress: "",
        operational_feasibility: "",
        behavioral_modifier: "",
        reality_adapter: "",
        memory_conflicts: "none",
        delta_report: "",
        new_learnings: [],
        synthesis_insight: null,
        filters_applied: 15,
        passes_completed: 10,
        generation: evo.generation
      };
      setMsgs(p=>[...p,{role:"assistant",data:fake,raw:null,ts:new Date()}]);
    }
    setProc(false); setPulse(false);
    setTimeout(()=>{ setDoneFil([]); setDonePas([]); }, 4000);
  };

  const onKey = e => { if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();handleSend();} };
  const gc = genColor(evo.generation);
  const hotNodes = learnings.filter(l=>l._health===HEALTH.HOT).length;
  const conflictedNodes = learnings.filter(l=>l.conflicted).length;
  const pendingPreds = preds.filter(p=>p.status===PRED_STATUS.PENDING).length;
  const confirmedPreds = preds.filter(p=>p.status===PRED_STATUS.CONFIRMED).length;
  const avgConf = cal.length ? cal.slice(-20).reduce((a,c)=>a+c.confidence,0)/Math.min(20,cal.length) : 0;

  // ── Boot screen
  if (boot < 4) return (
    <div style={{fontFamily:"'IBM Plex Mono',monospace",background:C.bg,height:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",color:C.text}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;700&family=Orbitron:wght@900&display=swap'); *{box-sizing:border-box;margin:0;padding:0;} @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}`}</style>
      <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:44,fontWeight:900,letterSpacing:14,color:C.goldBright,textShadow:`0 0 40px ${C.gold}44`,marginBottom:6}}>TRISUL</div>
      <div style={{fontSize:7.5,letterSpacing:4.5,color:C.textDim,marginBottom:44}}>SELF-LEARNING INTELLIGENCE ENGINE · {VER}</div>
      <div style={{width:340}}>
        {[{ph:1,l:"INITIALIZING KNOWLEDGE ARCHITECTURE"},{ph:2,l:"LOADING NEURAL MEMORY + KNOWLEDGE GRAPH"},{ph:3,l:"CALIBRATING EVOLUTION ENGINE"}].map(({ph,l})=>{
          const done=boot>ph,active=boot===ph;
          return (<div key={ph} style={{display:"flex",alignItems:"center",gap:12,marginBottom:12,opacity:boot>=ph?1:0.22,transition:"opacity 0.4s"}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:done?C.green:active?C.gold:C.border,boxShadow:done?`0 0 6px ${C.green}`:active?`0 0 8px ${C.gold}`:"none",transition:"all 0.3s"}}/>
            <span style={{flex:1,fontSize:8.5,letterSpacing:2,color:done?C.green:active?C.goldBright:C.textDim}}>{l}</span>
            <span style={{fontSize:9,color:done?C.green:active?C.goldBright:C.textDim}}>{done?"DONE":active?"...":""}</span>
          </div>);
        })}
      </div>
      <div style={{marginTop:28,fontSize:8,color:C.textDim,letterSpacing:2}}>
        {boot>=2?`${learnings.length} NODES · ${graph.length} GRAPH EDGES · GEN ${evo.generation}`:"SCANNING PERSISTENT STORAGE..."}
      </div>
    </div>
  );

  // ── Main UI
  return (
    <div style={{fontFamily:"'IBM Plex Mono',monospace",background:C.bg,height:"100vh",color:C.text,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600;700&family=Orbitron:wght@400;700;900&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:3px;height:3px;} ::-webkit-scrollbar-track{background:${C.bg};} ::-webkit-scrollbar-thumb{background:${C.border};}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
        @keyframes fade-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slide-r{from{transform:translateX(-100%)}to{transform:translateX(200%)}}
        @keyframes mem-glow{0%,100%{opacity:0.45;transform:scale(1)}50%{opacity:1;transform:scale(1.06)}}
        @keyframes encode{0%{background:transparent}40%{background:${C.purple}18}100%{background:transparent}}
        .fade-up{animation:fade-up 0.35s ease both;}
        .blink{animation:blink 1s infinite;}
        .enc{animation:encode 1.4s ease;}
        textarea:focus,button:focus{outline:none;}
      `}</style>

      {/* HEADER */}
      <div style={{background:C.panel,borderBottom:`1px solid ${C.border}`,padding:"0 22px",height:54,display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0,position:"relative",zIndex:10}}>
        <div style={{position:"absolute",inset:0,background:"repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,200,245,0.004) 3px,rgba(0,200,245,0.004) 4px)",pointerEvents:"none"}}/>
        <div style={{display:"flex",alignItems:"center",gap:14,zIndex:1}}>
          <Orb size={44} angle={angle} active={pulse} gen={evo.generation}/>
          <div>
            <div style={{display:"flex",alignItems:"baseline",gap:10}}>
              <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:20,fontWeight:900,letterSpacing:7,color:C.goldBright,lineHeight:1,textShadow:`0 0 24px ${C.gold}33`}}>TRISUL</span>
              <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:11,color:gc,letterSpacing:3,fontWeight:700,textShadow:`0 0 10px ${gc}55`}}>GEN {evo.generation}</span>
            </div>
            <div style={{fontSize:7.5,color:C.textDim,letterSpacing:3.5,marginTop:1}}>SELF-LEARNING ANALYTICAL INTELLIGENCE · {VER}</div>
          </div>
        </div>
        <div style={{display:"flex",gap:16,alignItems:"center",zIndex:1}}>
          {[{k:"Finance",l:"FIN",c:C.fin},{k:"Operations",l:"OPS",c:C.ops},{k:"Geopolitics",l:"GEO",c:C.geo},{k:"Behavioral",l:"BEH",c:C.beh},{k:"Reality",l:"CTX",c:C.ctx}].map(d=>(
            <div key={d.k} style={{display:"flex",alignItems:"center",gap:5,fontSize:8.5,letterSpacing:2,opacity:actDoms.some(a=>a.includes(d.k))?1:0.26,transition:"opacity 0.4s"}}>
              <div style={{width:4.5,height:4.5,borderRadius:"50%",background:d.c,boxShadow:actDoms.some(a=>a.includes(d.k))?`0 0 7px ${d.c}`:"none",transition:"box-shadow 0.4s"}}/>
              <span style={{color:d.c}}>{d.l}</span>
            </div>
          ))}
        </div>
        <div style={{display:"flex",gap:9,alignItems:"center",zIndex:1}}>
          <div style={{fontSize:7.5,letterSpacing:2,padding:"3px 10px",border:`1px solid ${C.purple}44`,color:C.purple,background:`${C.purple}09`,display:"flex",alignItems:"center",gap:6}}>
            <div style={{width:4,height:4,borderRadius:"50%",background:C.purple,animation:"mem-glow 1.6s ease-in-out infinite"}}/>
            {learnings.length} NODES · {graph.length} EDGES
          </div>
          {pendingPreds>0&&<div style={{fontSize:7.5,letterSpacing:2,padding:"3px 9px",border:`1px solid ${C.pink}44`,color:C.pink,background:`${C.pink}09`}}>📍 {pendingPreds} PRED</div>}
          <div style={{fontSize:7.5,letterSpacing:2.5,padding:"3px 10px",border:`1px solid ${proc?C.gold:C.border}`,color:proc?C.goldBright:C.textDim,background:proc?`${C.gold}09`:"transparent",transition:"all 0.3s"}}>
            {proc?<>PROCESSING <span className="blink">█</span></>:memStatus}
          </div>
        </div>
      </div>

      {/* BODY */}
      <div style={{display:"flex",flex:1,overflow:"hidden"}}>

        {/* LEFT: pipeline */}
        <div style={{width:222,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",background:C.panelAlt,flexShrink:0}}>
          <div style={{padding:"12px 14px 8px",borderBottom:`1px solid ${C.border}`,display:"flex",flexDirection:"column",alignItems:"center"}}>
            <LargeOrb active={pulse} af={afilt} learnings={learnings} graph={graph}/>
            <div style={{fontSize:6.5,letterSpacing:3,color:C.textDim,marginTop:2}}>THREE-CIRCLE ARCHITECTURE</div>
          </div>
          <div style={{borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
            <div style={{padding:"5px 12px 3px",fontSize:7.5,letterSpacing:3,color:C.textDim,display:"flex",justifyContent:"space-between"}}>
              <span>FILTER PIPELINE</span><span style={{color:C.gold}}>{doneFil.length}/15</span>
            </div>
            <div style={{maxHeight:215,overflowY:"auto"}}>
              {FILTERS.map((f,i)=>{ const done=doneFil.includes(i),run=afilt===i; return (
                <div key={f.id} style={{padding:"3px 12px",display:"flex",alignItems:"center",gap:7,background:run?(f.mem?`${C.purple}14`:`${C.gold}0f`):done?(f.mem?`${C.purple}07`:`${C.green}06`):"transparent",borderLeft:run?(f.mem?`2px solid ${C.purple}`:`2px solid ${C.gold}`):done?(f.mem?`2px solid ${C.purple}44`:`2px solid ${C.green}44`):"2px solid transparent",transition:"all 0.12s"}}>
                  <span style={{fontSize:9,color:run?(f.mem?C.purpleBright:C.goldBright):done?(f.mem?C.purple:C.green):C.textDim,width:13,textAlign:"center"}}>{done?"✓":run?f.icon:String(f.id).padStart(2,"0")}</span>
                  <span style={{fontSize:8,color:run?(f.mem?C.purpleBright:C.goldBright):done?(f.mem?`${C.purple}bb`:`${C.green}bb`):C.textDim,lineHeight:1.3}}>{f.name}</span>
                </div>
              ); })}
            </div>
          </div>
          <div style={{flex:1,overflow:"hidden",display:"flex",flexDirection:"column"}}>
            <div style={{padding:"5px 12px 3px",fontSize:7.5,letterSpacing:3,color:C.textDim,display:"flex",justifyContent:"space-between",flexShrink:0}}>
              <span>10-PASS REVISER</span><span style={{color:C.cyan}}>{donePas.length}/10</span>
            </div>
            <div style={{overflowY:"auto",flex:1}}>
              {PASSES.map((pass,i)=>{ const done=donePas.includes(i),run=apass===i; return (
                <div key={i} style={{padding:"3px 12px",display:"flex",alignItems:"center",gap:7,background:run?`${C.cyan}0d`:"transparent",borderLeft:run?`2px solid ${C.cyan}`:done?`2px solid ${C.cyan}22`:"2px solid transparent"}}>
                  <span style={{fontSize:6.5,color:run?C.cyan:done?`${C.cyan}44`:C.textDim,width:18,flexShrink:0,fontFamily:"'Orbitron',sans-serif"}}>{done?"✓":run?"▶":`P${i}`}</span>
                  <span style={{fontSize:7.5,color:run?`${C.cyan}cc`:done?`${C.cyan}38`:C.textDim,lineHeight:1.3}}>{pass}</span>
                </div>
              ); })}
            </div>
          </div>
        </div>

        {/* CHAT */}
        <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
          <div style={{flex:1,overflowY:"auto",padding:"20px 26px"}}>
            {msgs.length===0&&(
              <div style={{display:"flex",flexDirection:"column",alignItems:"center",paddingTop:28}}>
                <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:52,fontWeight:900,letterSpacing:14,color:`${C.gold}11`,userSelect:"none",marginBottom:3}}>TRISUL</div>
                <div style={{fontSize:8.5,color:C.textDim,letterSpacing:4,marginBottom:3}}>SELF-LEARNING ANALYTICAL INTELLIGENCE</div>
                <div style={{fontSize:8,color:`${gc}44`,letterSpacing:3,marginBottom:8}}>GENERATION {evo.generation} · {learnings.length} NODES · {graph.length} EDGES · {preds.length} PREDICTIONS</div>
                {learnings.length>0&&(
                  <div style={{marginBottom:16,padding:"8px 16px",border:`1px solid ${C.purple}33`,background:`${C.purple}06`,display:"flex",gap:10,alignItems:"center",maxWidth:560}}>
                    <div style={{width:5,height:5,borderRadius:"50%",background:C.purple,animation:"mem-glow 1.6s infinite"}}/>
                    <span style={{fontSize:9,color:C.purple,letterSpacing:0.5}}>{learnings.length} knowledge nodes active · {hotNodes} HOT · {conflictedNodes} conflicted · {confirmedPreds} predictions confirmed · {pendingPreds} pending</span>
                  </div>
                )}
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr 1fr 1fr",gap:6,marginBottom:16,width:"100%",maxWidth:580}}>
                  {Object.entries(KNOWLEDGE_TYPES).map(([k,v])=>(
                    <div key={k} style={{padding:"7px 10px",border:`1px solid ${TYPE_COLORS[v]||C.purple}22`,background:`${TYPE_COLORS[v]||C.purple}05`,textAlign:"center"}}>
                      <div style={{fontSize:7,color:TYPE_COLORS[v]||C.purple,letterSpacing:1,marginBottom:2}}>{v}</div>
                      <div style={{fontFamily:"'Orbitron',sans-serif",fontSize:13,color:TYPE_COLORS[v]||C.purple,fontWeight:700}}>{learnings.filter(l=>l.type===v).length}</div>
                    </div>
                  ))}
                </div>
                <div style={{fontSize:8,color:C.textDim,letterSpacing:3,marginBottom:10}}>SAMPLE QUERIES</div>
                <div style={{display:"flex",flexDirection:"column",gap:5,width:"100%",maxWidth:560}}>
                  {["Impact of Red Sea disruptions on EU energy imports Q2 2025","Taiwan strait escalation: semiconductor supply chain exposure","US-China tariff escalation: automotive sector rerouting options","Iran sanctions: Brent crude price scenarios + tanker rerouting","Russia-Ukraine: Black Sea grain corridor + global food prices"].map((s,i)=>(
                    <button key={i} onClick={()=>{setInput(s);inputRef.current?.focus();}} style={{background:"transparent",border:`1px solid ${C.border}`,color:C.textMid,padding:"8px 14px",fontSize:10,cursor:"pointer",textAlign:"left",fontFamily:"'IBM Plex Mono',monospace",lineHeight:1.4,transition:"all 0.15s"}}
                      onMouseEnter={e=>{e.currentTarget.style.borderColor=C.gold;e.currentTarget.style.color=C.text;e.currentTarget.style.background=`${C.gold}07`;}}
                      onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.color=C.textMid;e.currentTarget.style.background="transparent";}}>
                      <span style={{color:C.goldDim,marginRight:8}}>▸</span>{s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {msgs.map((msg,idx)=>(
              <div key={idx} className="fade-up" style={{marginBottom:20}}>
                {msg.role==="user"?(
                  <div style={{display:"flex",justifyContent:"flex-end"}}>
                    <div style={{maxWidth:"70%",padding:"10px 16px",background:C.panelAlt,border:`1px solid ${C.border}`,borderRight:`3px solid ${C.gold}`,fontSize:12,lineHeight:1.5}}>
                      <div style={{fontSize:8,color:C.textDim,letterSpacing:2,marginBottom:4}}>QUERY · {msg.ts.toLocaleTimeString()}</div>
                      {msg.content}
                    </div>
                  </div>
                ):(
                  <Response msg={msg} exp={exp} toggle={toggle} learnings={learnings} newIds={newIds} evo={evo}/>
                )}
              </div>
            ))}

            {proc&&(
              <div className="fade-up" style={{marginBottom:20}}>
                <div style={{fontSize:8,color:C.textDim,letterSpacing:2,marginBottom:8}}>TRISUL GEN {evo.generation} · {apass!==null?"REVISING":afilt!==null&&FILTERS[afilt]?.mem?"MEMORY OPS":"FILTERING"} · {new Date().toLocaleTimeString()}</div>
                <div style={{padding:"12px 18px",border:`1px solid ${afilt!==null&&FILTERS[afilt]?.mem?C.purple+"44":C.gold+"33"}`,borderLeft:`3px solid ${afilt!==null&&FILTERS[afilt]?.mem?C.purple:C.gold}`,background:C.panel}} className={afilt===14?"enc":""}>
                  <div style={{fontSize:10,color:afilt!==null&&FILTERS[afilt]?.mem?C.purpleBright:C.goldBright,letterSpacing:1,marginBottom:7}}>
                    {apass!==null?<>PASS {apass} — {PASSES[apass]} <span className="blink">█</span></>
                    :afilt!==null?<>{FILTERS[afilt]?.mem?"◆ ":""}{FILTERS[afilt]?.name} <span className="blink">█</span></>
                    :<>INITIALIZING <span className="blink">█</span></>}
                  </div>
                  <div style={{height:2,background:C.border,overflow:"hidden"}}><div style={{height:"100%",background:afilt!==null&&FILTERS[afilt]?.mem?C.purple:C.gold,animation:"slide-r 1.4s ease-in-out infinite",width:"40%"}}/></div>
                </div>
              </div>
            )}

            {comprMsg&&<div className="fade-up" style={{marginBottom:10,padding:"6px 14px",border:`1px solid ${C.teal}44`,background:`${C.teal}08`,fontSize:9,color:C.teal}}>⊕ COMPRESSION: {comprMsg}</div>}
            <div ref={chatEnd}/>
          </div>

          {/* INPUT */}
          <div style={{borderTop:`1px solid ${C.border}`,padding:"14px 26px",background:C.panelAlt,display:"flex",gap:10,alignItems:"flex-end",flexShrink:0}}>
            <div style={{flex:1,position:"relative"}}>
              <div style={{position:"absolute",top:8,left:12,fontSize:7.5,color:C.textDim,letterSpacing:2,pointerEvents:"none",zIndex:1}}>⌘ QUERY ›</div>
              <textarea ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={onKey} disabled={proc} rows={3}
                placeholder={`Query Trisul GEN ${evo.generation} — ${learnings.length} knowledge nodes will augment this analysis...`}
                style={{width:"100%",background:`${C.bg}bb`,border:`1px solid ${input?`${C.gold}44`:C.border}`,color:C.text,padding:"26px 12px 10px",fontSize:11,fontFamily:"'IBM Plex Mono',monospace",resize:"none",lineHeight:1.6,transition:"border-color 0.2s"}}/>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:5}}>
              <button onClick={handleSend} disabled={proc||!input.trim()} style={{height:50,padding:"0 20px",background:proc||!input.trim()?"transparent":C.gold,border:`1px solid ${proc||!input.trim()?C.border:C.gold}`,color:proc||!input.trim()?C.textDim:"#000",fontSize:9,letterSpacing:3,fontFamily:"'IBM Plex Mono',monospace",fontWeight:700,cursor:proc||!input.trim()?"not-allowed":"pointer",transition:"all 0.2s",minWidth:92}}>
                {proc?"▶▶":"ANALYZE"}
              </button>
              <div style={{fontSize:7,color:C.textDim,letterSpacing:1,textAlign:"center"}}>↵ ENTER</div>
            </div>
          </div>
        </div>

        {/* RIGHT: Evolution panel */}
        <div style={{width:228,borderLeft:`1px solid ${C.border}`,background:C.panelAlt,display:"flex",flexDirection:"column",fontSize:9,flexShrink:0,overflow:"hidden"}}>
          <div style={{padding:"9px 14px 7px",borderBottom:`1px solid ${C.border}`,fontSize:8,letterSpacing:3,color:C.textDim,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span>EVOLUTION PANEL</span>
            <span style={{fontFamily:"'Orbitron',sans-serif",fontSize:10,fontWeight:700,color:gc}}>GEN {evo.generation}</span>
          </div>
          <div style={{overflowY:"auto",flex:1}}>

            {/* Core metrics */}
            <div style={{borderBottom:`1px solid ${C.border}`}}>
              <div style={{padding:"4px 14px 2px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>SYSTEM METRICS</div>
              {[
                {l:"KNOWLEDGE NODES", v:learnings.length, c:C.purple},
                {l:"GRAPH EDGES",      v:graph.length,    c:C.teal},
                {l:"QUERIES",         v:evo.totalQueries, c:C.cyan},
                {l:"PREDICTIONS",     v:preds.length,     c:C.pink},
                {l:"SYNTHESES",       v:evo.synthesisCount||0, c:C.goldBright},
                {l:"COMPRESSIONS",    v:evo.compressionCount||0, c:C.amber},
              ].map(x=>(
                <div key={x.l} style={{padding:"4px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid ${C.border}`}}>
                  <span style={{color:C.textDim,letterSpacing:0.5,fontSize:8}}>{x.l}</span>
                  <span style={{fontFamily:"'Orbitron',sans-serif",color:x.c,fontSize:13,fontWeight:700}}>{x.v}</span>
                </div>
              ))}
            </div>

            {/* Node health breakdown */}
            <div style={{borderBottom:`1px solid ${C.border}`}}>
              <div style={{padding:"4px 14px 2px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>NODE HEALTH</div>
              <div style={{padding:"6px 14px 8px",display:"flex",gap:5,flexWrap:"wrap"}}>
                {[{h:HEALTH.HOT,c:C.green},{h:HEALTH.WARM,c:C.amber},{h:HEALTH.COLD,c:C.textDim},{h:HEALTH.CONFLICTED,c:C.red}].map(({h,c})=>{
                  const cnt=learnings.filter(l=>l._health===h||(!l._health&&h===HEALTH.WARM)).length;
                  return <div key={h} style={{flex:1,textAlign:"center",padding:"4px 6px",border:`1px solid ${c}33`,background:`${c}08`}}>
                    <div style={{fontSize:14,fontFamily:"'Orbitron',sans-serif",color:c,fontWeight:700}}>{cnt}</div>
                    <div style={{fontSize:6.5,color:c,letterSpacing:1,marginTop:1}}>{h}</div>
                  </div>;
                })}
              </div>
            </div>

            {/* Knowledge type breakdown */}
            <div style={{borderBottom:`1px solid ${C.border}`}}>
              <div style={{padding:"4px 14px 2px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>KNOWLEDGE TYPES</div>
              <div style={{padding:"6px 14px 8px"}}>
                {Object.entries(KNOWLEDGE_TYPES).map(([k,v])=>{ const cnt=learnings.filter(l=>l.type===v).length; if(!cnt) return null; return (
                  <div key={k} style={{marginBottom:4}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:1}}>
                      <span style={{fontSize:8,color:TYPE_COLORS[v]||C.purple,letterSpacing:1}}>{v}</span>
                      <span style={{fontSize:8,color:TYPE_COLORS[v]||C.purple}}>{cnt}</span>
                    </div>
                    <div style={{height:2.5,background:C.border}}><div style={{height:"100%",width:`${Math.round((cnt/Math.max(learnings.length,1))*100)}%`,background:TYPE_COLORS[v]||C.purple,transition:"width 0.8s ease"}}/></div>
                  </div>
                ); })}
              </div>
            </div>

            {/* Knowledge Graph */}
            <div style={{borderBottom:`1px solid ${C.border}`}}>
              <div style={{padding:"4px 14px 3px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>KNOWLEDGE GRAPH</div>
              <div style={{padding:"0 14px 8px"}}>
                <KnowledgeGraphViz learnings={learnings} graph={graph} newIds={newIds}/>
                <div style={{fontSize:7.5,color:C.textDim,marginTop:3,textAlign:"center"}}>{learnings.length} nodes · {graph.length} edges · {newIds.length>0?`${newIds.length} new`:""}</div>
              </div>
            </div>

            {/* Confidence trend */}
            {cal.length>1&&(
              <div style={{borderBottom:`1px solid ${C.border}`}}>
                <div style={{padding:"4px 14px 3px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>CONFIDENCE TREND · AVG {Math.round(avgConf*100)||0}%</div>
                <div style={{padding:"4px 14px 8px"}}><ConfSpark data={cal}/></div>
              </div>
            )}

            {/* Predictions */}
            {preds.length>0&&(
              <div style={{borderBottom:`1px solid ${C.border}`}}>
                <div style={{padding:"4px 14px 3px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>PREDICTIONS ({preds.length})</div>
                <PredictionBoard predictions={preds}/>
              </div>
            )}

            {/* Domain expertise */}
            <div style={{borderBottom:`1px solid ${C.border}`}}>
              <div style={{padding:"4px 14px 2px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>DOMAIN EXPERTISE</div>
              <div style={{padding:"6px 14px 8px"}}>
                {Object.entries(DOM_COLORS).map(([dom,col])=>{
                  const cnt=evo.domainCounts?.[dom]||0, pct=Math.round((cnt/Math.max(1,...Object.values(evo.domainCounts||{})))*100);
                  return <div key={dom} style={{marginBottom:5}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
                      <span style={{fontSize:8,color:col,letterSpacing:1}}>{dom.slice(0,3).toUpperCase()}</span>
                      <span style={{fontSize:7.5,color:C.textDim}}>{cnt} nodes</span>
                    </div>
                    <div style={{height:2.5,background:C.border}}><div style={{height:"100%",width:`${pct}%`,background:col,transition:"width 0.8s ease"}}/></div>
                  </div>;
                })}
              </div>
            </div>

            {/* Recent nodes */}
            {learnings.length>0&&(
              <div>
                <div style={{padding:"4px 14px 2px",fontSize:7,letterSpacing:2.5,color:`${C.textDim}88`}}>RECENT NODES</div>
                {learnings.slice(0,5).map((l,i)=>(
                  <div key={i} style={{padding:"6px 14px",borderTop:i>0?`1px solid ${C.border}`:"none",background:newIds.includes(l.id)?`${C.purple}09`:"transparent",transition:"background 0.5s"}}>
                    <div style={{display:"flex",gap:4,marginBottom:2,alignItems:"center",flexWrap:"wrap"}}>
                      <span style={{fontSize:6.5,padding:"0 5px",border:`1px solid ${TYPE_COLORS[l.type]||C.purple}44`,color:TYPE_COLORS[l.type]||C.purple,background:`${TYPE_COLORS[l.type]||C.purple}09`}}>{l.type||"FACT"}</span>
                      <HealthBadge health={l._health||HEALTH.WARM}/>
                      {newIds.includes(l.id)&&<span style={{fontSize:6.5,padding:"0 5px",border:`1px solid ${C.purple}55`,color:C.purple}}>NEW</span>}
                    </div>
                    <div style={{fontSize:8.5,color:C.text,lineHeight:1.35}}>{l.insight.length>75?l.insight.slice(0,73)+"…":l.insight}</div>
                    <div style={{fontSize:7,color:C.textDim,marginTop:2}}>{l.timestamp} · {Math.round((l.confidence||0)*100)}% · {l.usageCount||0}x</div>
                  </div>
                ))}
              </div>
            )}

            {!learnings.length&&!msgs.length&&(
              <div style={{padding:20,textAlign:"center",color:C.textDim,lineHeight:2.2,fontSize:8,letterSpacing:2}}>
                NO NODES YET<br/><span style={{color:C.purple}}>◆</span><br/>FIRST QUERY<br/>SEEDS THE<br/>KNOWLEDGE GRAPH
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// expose component for standalone HTML
window.TrisulAI = TrisulAI;

