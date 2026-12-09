'use client';

import { useId, useState } from 'react';
import './ModelDiagrams.css';
import './TransitiveComparison.css';

const MAIN = ['Asha', 'Bela', 'Ciro', 'Dara', 'Evan', 'Faye', 'Gita', 'Hadi', 'Mara', 'Oren', 'Tavi', 'Ilan', 'Rumi', 'Zoya', 'Kian', 'Lena', 'Nuri', 'Pia', 'Sami', 'Yara', 'Zain', 'Amin', 'Eira', 'Noor'];
const DISTRACTORS = ['Sela', 'Niko', 'Uma'];
const START = 8;
const FACTS = [
  ...MAIN.slice(0, -1).map((name, index) => ({ text: `${name} is taller than ${MAIN[index + 1]}.`, edge: index })),
  ...DISTRACTORS.slice(0, -1).map((name, index) => ({ text: `${name} is taller than ${DISTRACTORS[index + 1]}.`, edge: -1 })),
];

function shuffledFacts(seed: number) {
  const facts = [...FACTS];
  let state = seed + 71;
  for (let i = facts.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [facts[i], facts[j]] = [facts[j], facts[i]];
  }
  return facts;
}

export function TransitiveComparison() {
  const [hops, setHops] = useState(2);
  const [shuffle, setShuffle] = useState(0);
  const id = useId().replace(/:/g, '');
  const path = MAIN.slice(START, START + hops + 1);
  const target = path[path.length - 1];
  return <figure className="model-diagram comparison-task" aria-label="An example of the transitive comparison task">
    <figcaption>Figure 1. A comparison question</figcaption>
    <div className="stack-controls comparison-hop-controls" role="group" aria-label="Question hop count">
      <span>Hops</span>
      {[1, 2, 3, 4, 5, 6].map(value => <button key={value} type="button" aria-pressed={hops === value} onClick={() => setHops(value)}>{value}</button>)}
    </div>
    <div className="comparison-question" aria-live="polite">
      <p>Is Mara taller than {target}?</p>
      <span>Yes</span>
    </div>
    <div className="comparison-path-scroll" tabIndex={0} aria-label={`${hops} comparisons from Mara to ${target}`}>
      <ol className="comparison-path">
        {path.map((name, index) => <li key={name}>
          {index > 0 && <span className="comparison-path-edge" aria-label={`Hop ${index}`}><small>{index}</small><span aria-hidden="true">→</span></span>}
          <span className="comparison-path-name">{name}</span>
        </li>)}
      </ol>
    </div>
    <p className="comparison-explanation">{hops === 1 ? 'One comparison connects' : `${hops} comparisons connect`} Mara and {target}.</p>

    <div className="comparison-context">
      <div className="comparison-context-heading">Main chain of 24 entities</div>
      <svg className="comparison-overview" viewBox="0 0 900 55" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
        <title id={`${id}-title`}>The queried path inside the main chain</title>
        <desc id={`${id}-desc`}>{`The main chain has 24 entities and 23 comparisons. The highlighted ${hops} comparisons connect Mara to ${target}. Arrows point from taller to shorter.`}</desc>
        <defs><marker id={`${id}-arrow`} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L6 3L0 6" fill="context-stroke" /></marker></defs>
        {MAIN.slice(0, -1).map((name, index) => <line key={name} x1={20 + index * 37 + 7} x2={20 + (index + 1) * 37 - 9} y1="27" y2="27" markerEnd={`url(#${id}-arrow)`} className={index >= START && index < START + hops ? 'comparison-edge comparison-selected' : 'comparison-edge'} />)}
        {MAIN.map((name, index) => <circle key={name} data-chain-node={index} cx={20 + index * 37} cy="27" r="5" className={index >= START && index <= START + hops ? 'comparison-node comparison-selected' : 'comparison-node'}><title>{name}</title></circle>)}
      </svg>
      <div className="comparison-context-heading">Separate distractor chain</div>
      <div className="comparison-distractors" aria-label="Sela is taller than Niko and Niko is taller than Uma">
        <span>Sela</span><span aria-hidden="true">→</span><span>Niko</span><span aria-hidden="true">→</span><span>Uma</span>
      </div>
    </div>
    <p className="stack-study-note">Blue marks the path needed for the answer. Arrows point from taller to shorter.</p>
    <details className="comparison-prompt">
      <summary>See all 25 shuffled comparisons</summary>
      <div className="stack-controls"><button type="button" onClick={() => setShuffle(value => value + 1)}>Shuffle again</button></div>
      <ul aria-label="The 25 facts in the prompt">
        {shuffledFacts(shuffle).map(fact => <li key={fact.text} className={fact.edge >= START && fact.edge < START + hops ? 'comparison-relevant-fact' : undefined}>{fact.text}</li>)}
      </ul>
      <p className="comparison-prompt-question">Is Mara taller than {target}?</p>
    </details>
  </figure>;
}
