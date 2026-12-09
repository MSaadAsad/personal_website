'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { loopStudyData } from './LoopStudyData';
import './ResearchExplorer.css';
import './ModelDiagrams.css';
import './JevPartTwo.css';

const WHITE = '#fff';
const ELECTRIC = '#0000ee';
const INK = '#091a45';
type Task = 'Comparison' | 'Deduction';
type View = 'hops' | 'runs' | 'controls' | 'depth_cost' | 'mechanism' | 'banks' | 'effort' | 'pareto' | 'scale';
type Point = { x: number; value: number; label?: string; extra?: string };
type Series = { name: string; color: string; dash?: string; shape?: 'circle' | 'square' | 'diamond'; points: Point[] };

function ChoiceGroup({ label, value, options, onChange }: {
  label: string; value: string; options: [string, string][]; onChange: (value: string) => void;
}) {
  return <div className="research-choice" role="group" aria-label={label}>
    <span className="research-choice-label">{label}</span>
    <div className="research-choice-options">
      {options.map(([id, title]) => <button key={id} type="button" aria-pressed={value === id}
        className={value === id ? 'selected' : ''} onClick={() => onChange(id)}>{title}</button>)}
    </div>
  </div>;
}

// Use Part One's concrete-mask treatment, so all figure windows reveal the
// same site background. Observing the article also handles responsive reflow.
function ResearchFigure({ children, caption, label, notes }: { children: ReactNode; caption: string; label: string; notes?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const article = ref.current?.closest('article');
    if (!article) return;
    let frame = 0;
    const update = () => {
      const rect = article.getBoundingClientRect();
      let path = `M0 0H${rect.width}V${rect.height}H0Z`;
      article.querySelectorAll<HTMLElement>('.research-figure').forEach(figure => {
        // Closed details retain descendant layout boxes in some browsers.
        if (figure.closest('details:not([open])')) return;
        const box = figure.getBoundingClientRect();
        if (box.width <= 0 || box.height <= 0) return;
        path += `M${box.left - rect.left} ${box.top - rect.top}h${box.width}v${box.height}h-${box.width}Z`;
      });
      const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="${rect.width}" height="${rect.height}" viewBox="0 0 ${rect.width} ${rect.height}"><path fill="white" fill-rule="evenodd" d="${path}"/></svg>`;
      article.style.setProperty('--research-cutout-mask', `url("data:image/svg+xml,${encodeURIComponent(mask)}")`);
      article.classList.add('research-cutout');
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(article);
    article.querySelectorAll('.research-figure').forEach(figure => observer.observe(figure));
    window.addEventListener('resize', schedule);
    article.addEventListener('toggle', schedule, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      article.removeEventListener('toggle', schedule, true);
    };
  }, []);
  return <figure ref={ref} className="research-figure loop-study-figure" aria-label={label}>
    <div className="research-card">{children}</div>
    <figcaption>{caption}</figcaption>
    {notes && <details className="loop-study-details"><summary>Evaluation details</summary><div>{notes}</div></details>}
  </figure>;
}

type ReferenceLine = {
  value: number;
  label: string;
  placement?: 'above' | 'below';
  align?: 'left' | 'right' | 'afterPass';
};

function formatMeasure(value: number, yLabel: string) {
  if (yLabel === 'Accuracy' || yLabel.includes('%')) return `${value.toFixed(1)}%`;
  if (yLabel.includes('Milliseconds')) return `${value.toFixed(1)} ms`;
  if (yLabel.includes('pass')) return `${value.toFixed(1)} passes`;
  return value.toFixed(1);
}

function formatXHeading(x: number, xLabel: string) {
  if (xLabel.includes('pass')) return `${x} ${x === 1 ? 'pass' : 'passes'}`;
  if (xLabel.includes('hop')) return `${x} ${x === 1 ? 'hop' : 'hops'}`;
  if (xLabel.includes('block')) return `Block ${x}`;
  return `${xLabel} ${x}`;
}

function ChartTooltip({ x, y, width, height, heading, rows, plotLeft, plotRight, plotTop }: {
  x: number;
  y: number;
  width: number;
  height: number;
  heading: string;
  rows: { label: string; value: string; color?: string; dashed?: boolean }[];
  plotLeft: number;
  plotRight: number;
  plotTop: number;
}) {
  const padX = 12;
  const padY = 11;
  const rowH = 19;
  const boxH = padY * 2 + 17 + rows.length * rowH;
  const maxTextLen = Math.max(
    heading.length,
    ...rows.map(r => r.label.length + r.value.length + 4),
  );
  const boxW = Math.max(width, Math.min(340, maxTextLen * 7.6 + padX * 2 + 20));
  const preferRight = x + 16 + boxW <= plotRight + 24;
  const boxX = Math.max(plotLeft, preferRight ? x + 16 : x - 16 - boxW);
  const boxY = Math.max(plotTop, Math.min(height - boxH - 10, y - boxH / 2));

  return <g className="loop-tooltip" pointerEvents="none">
    <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="2" fill={INK} fillOpacity="0.96" stroke={WHITE} strokeWidth="1.2" />
    <text x={boxX + padX} y={boxY + padY + 11} className="loop-tooltip-heading">{heading}</text>
    {rows.map((row, index) => {
      const ry = boxY + padY + 17 + (index + 1) * rowH - 4;
      return <g key={`${row.label}-${index}`}>
        {row.color && (row.dashed
          ? <line x1={boxX + padX} x2={boxX + padX + 12} y1={ry - 4} y2={ry - 4} stroke={row.color} strokeWidth="2" strokeDasharray="3 2" />
          : <circle cx={boxX + padX + 5} cy={ry - 4} r="3.6" fill={row.color} stroke={WHITE} strokeWidth="0.9" />)}
        <text x={boxX + padX + (row.color ? 18 : 0)} y={ry} className="loop-tooltip-label">{row.label}</text>
        <text x={boxX + boxW - padX} y={ry} textAnchor="end" className="loop-tooltip-value">{row.value}</text>
      </g>;
    })}
  </g>;
}

function Marker({ x, y, color, shape = 'circle', active = false, title }: { x: number; y: number; color: string; shape?: Series['shape']; active?: boolean; title: string }) {
  const stroke = active ? WHITE : INK;
  const strokeWidth = active ? 2.4 : 1.8;
  if (shape === 'square') {
    const half = active ? 6.8 : 5.5;
    return <rect x={x - half} y={y - half} width={half * 2} height={half * 2} fill={color} stroke={stroke} strokeWidth={strokeWidth}><title>{title}</title></rect>;
  }
  if (shape === 'diamond') {
    const r = active ? 8.5 : 7;
    return <path d={`M${x} ${y - r}l${r} ${r}-${r} ${r}-${r}-${r}Z`} fill={color} stroke={stroke} strokeWidth={strokeWidth}><title>{title}</title></path>;
  }
  return <circle cx={x} cy={y} r={active ? 6.4 : 4.8} fill={color} stroke={stroke} strokeWidth={strokeWidth}><title>{title}</title></circle>;
}

function LineChart({ title, xLabel, yLabel, series, domain, ticks, xTicks, trainedRange, reference, passLine }: {
  title: string; xLabel: string; yLabel: string; series: Series[];
  domain: [number, number]; ticks: number[]; xTicks: number[];
  trainedRange?: [number, number]; reference?: ReferenceLine; passLine?: number;
}) {
  const [hovered, setHovered] = useState<{ kind: 'x'; x: number } | { kind: 'ref'; x: number } | null>(null);
  useEffect(() => { setHovered(null); }, [title, xLabel, yLabel]);
  const W = 900, H = 470, L = 82, R = 858, B = 382;
  const isHopChart = xLabel === 'Question hop count' && Boolean(trainedRange);
  const T = series.length > 2 ? (isHopChart ? 118 : 100) : (series.length > 1 ? 88 : 65);
  const values = series.flatMap(s => s.points.map(p => p.x));
  const uniqueX = [...new Set(values)].sort((a, b) => a - b);
  const minX = Math.min(...values), maxX = Math.max(...values);
  const X = (v: number) => L + (v - minX) / (maxX - minX || 1) * (R - L);
  const Y = (v: number) => B - (v - domain[0]) / (domain[1] - domain[0]) * (B - T);
  const path = (points: Point[]) => points.map((p, i) => `${i ? 'L' : 'M'}${X(p.x)} ${Y(p.value)}`).join(' ');

  const refAlign = reference?.align ?? 'right';
  const refPlacement = reference?.placement ?? 'above';
  const refLabelX = refAlign === 'afterPass' && passLine !== undefined
    ? X(passLine) + 12
    : refAlign === 'left'
      ? L + 8
      : R - 4;
  const refTextAnchor = refAlign === 'right' ? 'end' : 'start';
  const refLabelY = reference ? Y(reference.value) + (refPlacement === 'below' ? 17 : -9) : 0;

  const activePoints = hovered?.kind === 'x'
    ? series.map(s => {
        const pt = s.points.find(p => p.x === hovered.x);
        return pt ? { series: s, point: pt } : null;
      }).filter((item): item is { series: Series; point: Point } => item !== null)
    : [];

  return <svg className="research-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} onMouseLeave={() => setHovered(null)}>
    <title>{title}</title><desc>Hover or focus a point or reference line to read exact measured values.</desc>
    <text x="34" y="30" className="research-chart-title">{title}</text>
    {trainedRange && <rect x={X(trainedRange[0])} y={T} width={X(trainedRange[1]) - X(trainedRange[0])} height={B - T} fill="rgba(255,255,255,.09)" data-shaded-range={trainedRange.join('-')} />}
    {ticks.map(v => <g key={v}><line x1={L} x2={R} y1={Y(v)} y2={Y(v)} className="chart-grid" />
      <text x={L - 12} y={Y(v) + 4} textAnchor="end" className="chart-tick">{v}{yLabel === 'Accuracy' ? '%' : ''}</text></g>)}
    {passLine && <><line x1={X(passLine)} x2={X(passLine)} y1={T} y2={B} className="chart-reference" />
      <text x={X(passLine) + 8} y={T + 17} className="chart-reference-label">Trained with {passLine} passes</text></>}
    {reference && <g className="loop-hit-target" tabIndex={0}
      onMouseEnter={e => {
        const svg = e.currentTarget.ownerSVGElement;
        if (!svg) return setHovered({ kind: 'ref', x: refLabelX });
        const rect = svg.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / (rect.width || 1)) * W;
        setHovered({ kind: 'ref', x: Math.max(L + 20, Math.min(R - 20, svgX)) });
      }}
      onMouseMove={e => {
        const svg = e.currentTarget.ownerSVGElement;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / (rect.width || 1)) * W;
        setHovered({ kind: 'ref', x: Math.max(L + 20, Math.min(R - 20, svgX)) });
      }}
      onFocus={() => setHovered({ kind: 'ref', x: refLabelX })}
      onBlur={() => setHovered(null)}
    >
      <line x1={L} x2={R} y1={Y(reference.value)} y2={Y(reference.value)}
        className={`chart-reference${hovered?.kind === 'ref' ? ' loop-reference-active' : ''}`} />
      <line x1={L} x2={R} y1={Y(reference.value)} y2={Y(reference.value)} stroke="transparent" strokeWidth="18" />
      <text x={refLabelX} y={refLabelY} textAnchor={refTextAnchor} className="chart-reference-label">{reference.label}</text>
      <title>{`${reference.label} ${formatMeasure(reference.value, yLabel)}`}</title>
    </g>}
    {trainedRange && xLabel === 'Decoder block' && <text x={X(10.5)} y={B - 12} textAnchor="middle" className="chart-reference-label">Looped unit</text>}
    <line x1={L} x2={R} y1={B} y2={B} className="chart-axis" />
    {xTicks.map(v => <text key={v} x={X(v)} y={B + 23} textAnchor="middle" className="chart-tick">{v}</text>)}
    {hovered?.kind === 'x' && <line x1={X(hovered.x)} x2={X(hovered.x)} y1={T} y2={B} className="loop-hover-guide" pointerEvents="none" />}
    {series.map((s, index) => <g key={s.name}>
      <path d={path(s.points)} fill="none" stroke={INK} strokeWidth="5" strokeDasharray={s.dash} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path(s.points)} fill="none" stroke={s.color} strokeWidth="2.8" strokeDasharray={s.dash} strokeLinecap="round" strokeLinejoin="round" />
      {s.points.map(p => <g key={p.x} className="loop-hit-target" tabIndex={0}
        onMouseEnter={() => setHovered({ kind: 'x', x: p.x })}
        onFocus={() => setHovered({ kind: 'x', x: p.x })}
        onBlur={() => setHovered(null)}
      >
        <Marker x={X(p.x)} y={Y(p.value)} color={s.color} shape={s.shape} active={hovered?.kind === 'x' && hovered.x === p.x}
          title={`${s.name} · ${formatXHeading(p.x, xLabel)} · ${formatMeasure(p.value, yLabel)}`} />
        <circle cx={X(p.x)} cy={Y(p.value)} r="16" fill="transparent" />
      </g>)}
      {series.length > 1 && <g transform={`translate(${L + (index % 2) * 370} ${index < 2 ? 56 : 81})`}>
        <line x1="0" x2="24" y1="0" y2="0" stroke={INK} strokeWidth="5" strokeDasharray={s.dash} />
        <line x1="0" x2="24" y1="0" y2="0" stroke={s.color} strokeWidth="2.8" strokeDasharray={s.dash} />
        <Marker x={12} y={0} color={s.color} shape={s.shape} title={s.name} />
        <text x="33" y="4" className="chart-legend">{s.name}</text>
      </g>}
    </g>)}
    {uniqueX.map((xVal, i) => {
      const left = i === 0 ? L : (X(uniqueX[i - 1]) + X(xVal)) / 2;
      const right = i === uniqueX.length - 1 ? R : (X(xVal) + X(uniqueX[i + 1])) / 2;
      const refY = reference ? Y(reference.value) : null;
      const gapAbove = refPlacement === 'above' ? 24 : 10;
      const gapBelow = refPlacement === 'below' ? 24 : 10;
      const topH = refY !== null ? Math.max(0, refY - gapAbove - T) : B - T;
      const bottomY = refY !== null ? Math.min(B, refY + gapBelow) : B;
      const bottomH = Math.max(0, B - bottomY);
      return <g key={`band-${xVal}`}>
        {topH > 0 && <rect x={left} y={T} width={Math.max(1, right - left)} height={topH} fill="transparent" className="loop-hit-band"
          onMouseEnter={() => setHovered({ kind: 'x', x: xVal })} />}
        {bottomH > 0 && <rect x={left} y={bottomY} width={Math.max(1, right - left)} height={bottomH} fill="transparent" className="loop-hit-band"
          onMouseEnter={() => setHovered({ kind: 'x', x: xVal })} />}
      </g>;
    })}
    {series.map(s => s.points.map(p => <circle key={`hit-${s.name}-${p.x}`} cx={X(p.x)} cy={Y(p.value)} r="15" fill="transparent" className="loop-hit-target"
      onMouseEnter={() => setHovered({ kind: 'x', x: p.x })} />))}
    {hovered?.kind === 'x' && activePoints.length > 0 && <ChartTooltip
      x={X(hovered.x)}
      y={activePoints.reduce((sum, item) => sum + Y(item.point.value), 0) / activePoints.length}
      width={185}
      height={B}
      plotLeft={L}
      plotRight={R}
      plotTop={T}
      heading={formatXHeading(hovered.x, xLabel)}
      rows={activePoints.flatMap(item => {
        const base = [{
          label: item.series.name,
          value: formatMeasure(item.point.value, yLabel),
          color: item.series.color,
          dashed: Boolean(item.series.dash),
        }];
        return item.point.extra ? [...base, { label: 'Measured time', value: item.point.extra }] : base;
      })}
    />}
    {hovered?.kind === 'ref' && reference && <ChartTooltip
      x={hovered.x}
      y={Y(reference.value)}
      width={195}
      height={B}
      plotLeft={L}
      plotRight={R}
      plotTop={T}
      heading={reference.label}
      rows={[{ label: yLabel.includes('%') ? 'Accuracy' : yLabel, value: formatMeasure(reference.value, yLabel), color: WHITE, dashed: true }]}
    />}
    <text x={(L + R) / 2} y="447" textAnchor="middle" className="chart-label">{xLabel.toUpperCase()}</text>
    <text transform={`translate(22 ${(T + B) / 2}) rotate(-90)`} textAnchor="middle" className="chart-label">{yLabel.toUpperCase()}</text>
    {isHopChart && <>
      <text x={(X(1) + X(3.5)) / 2} y={T - 12} textAnchor="middle" className="chart-reference-label">Training hops 1–3</text>
      <text x={(X(3.5) + R) / 2} y={T - 12} textAnchor="middle" className="chart-reference-label">Unseen hops 4–6</text>
    </>}
  </svg>;
}

function RunChart() {
  const [detail, setDetail] = useState('average');
  const [hovered, setHovered] = useState<{ label: string; group: string; seed: number; count: number; value: number; mean: number; x: number; y: number } | null>(null);
  const individual = detail === 'runs';
  const names: Record<string, string> = {
    '4B comparison · split 2': 'Comparison 4B',
    '2B comparison': 'Comparison 2B',
    '9B comparison': 'Comparison 9B',
    '4B deduction · split 1': 'Deduction 4B',
    '4B deduction · split 2': 'Deduction 4B replication',
  };
  const groups = [...new Set(loopStudyData.gains.map(row => row.setting))];
  const W = 900, H = 430, L = 290, R = 815, T = 84, B = 344;
  const max = 10;
  const X = (value: number) => L + value / max * (R - L);
  const ticks = [0, 2, 4, 6, 8, 10];
  let runNumber = 0;
  const layout = groups.map((name, index) => {
    const values = loopStudyData.gains.filter(row => row.setting === name);
    const y = T + index * (B - T) / (groups.length - 1);
    const mean = values.reduce((sum, row) => sum + row.k8_minus_k4_pp, 0) / values.length;
    const minVal = Math.min(...values.map(r => r.k8_minus_k4_pp));
    const maxVal = Math.max(...values.map(r => r.k8_minus_k4_pp));
    const mid = (values.length - 1) / 2;
    const step = values.length > 3 ? 7 : 9;
    const runs = values.map((row, idx) => ({
      y: y + (idx - mid) * step,
      value: row.k8_minus_k4_pp,
      label: `Run ${++runNumber}`,
      seed: row.seed,
    }));
    return { name, label: names[name], y, mean, minVal, maxVal, count: values.length, runs };
  });

  return <>
    <div className="research-controls"><ChoiceGroup label="Show" value={detail} options={[["average", "Averages"], ["runs", "Each run"]]} onChange={v => { setDetail(v); setHovered(null); }} /></div>
    <svg className="research-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Accuracy improvement from four to eight passes" onMouseLeave={() => setHovered(null)}>
      <title>Accuracy improvement from four to eight passes</title>
      <text x="34" y="30" className="research-chart-title">Accuracy improvement from four to eight passes</text>
      {ticks.map(value => <g key={value}>
        <line x1={X(value)} x2={X(value)} y1="54" y2={B + 18} className={value === 0 ? 'chart-axis' : 'chart-grid'} />
        <text x={X(value)} y={B + 42} textAnchor="middle" className="chart-tick">{value}</text>
      </g>)}
      {layout.map(group => {
        const isGroupActive = hovered?.group === group.label && hovered.seed === 0;
        return <g key={group.name}>
          <text x={L - 18} y={group.y + 4} textAnchor="end" className="chart-tick">{group.label}</text>
          {!individual ? <g className="loop-hit-target loop-layer-fade" tabIndex={0}
            onMouseEnter={() => setHovered({ label: group.label, group: group.label, seed: 0, count: group.count, value: group.mean, mean: group.mean, x: X(group.mean), y: group.y })}
            onFocus={() => setHovered({ label: group.label, group: group.label, seed: 0, count: group.count, value: group.mean, mean: group.mean, x: X(group.mean), y: group.y })}
            onBlur={() => setHovered(null)}
          >
            <rect x={L - 260} y={group.y - 18} width={R - L + 315} height="36" fill="transparent" />
            <line x1={X(0)} x2={X(group.mean)} y1={group.y} y2={group.y} stroke={WHITE} strokeWidth={isGroupActive ? 3 : 2} />
            <circle className="loop-average-point" cx={X(group.mean)} cy={group.y} r={isGroupActive ? 6.5 : 5} fill={ELECTRIC} stroke={isGroupActive ? WHITE : INK} strokeWidth={isGroupActive ? 2.4 : 1.8}>
              <title>{`${group.label} average improves by ${group.mean.toFixed(1)} percentage points`}</title>
            </circle>
            <text x={X(group.mean) + 12} y={group.y + 4} className="chart-tick">+{group.mean.toFixed(1)}</text>
          </g> : <g className="loop-layer-fade">
            <line x1={X(group.minVal)} x2={X(group.maxVal)} y1={group.y} y2={group.y} stroke={WHITE} strokeOpacity="0.45" strokeWidth="1.8" />
            <g className="loop-hit-target" tabIndex={0}
              onMouseEnter={() => setHovered({ label: group.label, group: group.label, seed: 0, count: group.count, value: group.mean, mean: group.mean, x: X(group.mean), y: group.y })}
              onFocus={() => setHovered({ label: group.label, group: group.label, seed: 0, count: group.count, value: group.mean, mean: group.mean, x: X(group.mean), y: group.y })}
              onBlur={() => setHovered(null)}
            >
              <line x1={X(group.mean)} x2={X(group.mean)} y1={group.y - 18} y2={group.y + 18} stroke={INK} strokeWidth="5" />
              <line x1={X(group.mean)} x2={X(group.mean)} y1={group.y - 18} y2={group.y + 18} stroke={WHITE} strokeWidth="2.4" />
              <rect x={X(group.mean) - 8} y={group.y - 20} width="16" height="40" fill="transparent" />
            </g>
            {group.runs.map(run => {
              const isRunActive = hovered?.group === group.label && hovered.seed === run.seed;
              return <g key={run.seed} className="loop-hit-target" tabIndex={0}
                onMouseEnter={() => setHovered({ label: run.label, group: group.label, seed: run.seed, count: group.count, value: run.value, mean: group.mean, x: X(run.value), y: run.y })}
                onFocus={() => setHovered({ label: run.label, group: group.label, seed: run.seed, count: group.count, value: run.value, mean: group.mean, x: X(run.value), y: run.y })}
                onBlur={() => setHovered(null)}
              >
                <circle className="loop-run-point" cx={X(run.value)} cy={run.y} r={isRunActive ? 6.4 : 4.8} fill={ELECTRIC} stroke={isRunActive ? WHITE : INK} strokeWidth={isRunActive ? 2.4 : 1.8}>
                  <title>{`${group.label} run ${run.seed} improves by ${run.value.toFixed(1)} percentage points`}</title>
                </circle>
                <circle cx={X(run.value)} cy={run.y} r="10" fill="transparent" />
              </g>;
            })}
            <text x="832" y={group.y + 4} className="chart-tick">+{group.mean.toFixed(1)}</text>
          </g>}
        </g>;
      })}
      {hovered && <ChartTooltip
        x={hovered.x}
        y={hovered.y}
        width={220}
        height={B + 18}
        plotLeft={L}
        plotRight={R}
        plotTop={54}
        heading={hovered.seed ? `${hovered.group} (${hovered.label})` : hovered.group}
        rows={hovered.seed
          ? [
              { label: `Seed ${hovered.seed}`, value: `+${hovered.value.toFixed(1)} pp`, color: ELECTRIC },
              { label: `Mean of ${hovered.count} runs`, value: `+${hovered.mean.toFixed(1)} pp`, color: WHITE },
            ]
          : [
              { label: `Mean of ${hovered.count} runs`, value: `+${hovered.mean.toFixed(1)} pp`, color: ELECTRIC },
            ]}
      />}
      <text x={(L + R) / 2} y={H - 14} textAnchor="middle" className="chart-label">ACCURACY IMPROVEMENT IN PERCENTAGE POINTS</text>
    </svg>
  </>;
}

function ControlChart({ task }: { task: Task }) {
  const [hovered, setHovered] = useState<{ condition: string; seed?: number; value: number; mean: number; color: string; x: number; y: number } | null>(null);
  useEffect(() => { setHovered(null); }, [task]);
  const rows = loopStudyData.controls.filter(row => row.task === task);
  const names = [...new Set(rows.map(row => row.condition))];
  const L = 320, R = 820, T = 100, B = 382;
  const lower = task === 'Comparison' ? 50 : 65, upper = task === 'Comparison' ? 80 : 95;
  const ticks = task === 'Comparison' ? [50, 55, 60, 65, 70, 75, 80] : [65, 70, 75, 80, 85, 90, 95];
  const X = (v: number) => L + (v - lower) / (upper - lower) * (R - L);
  return <svg className="research-chart" viewBox="0 0 900 470" role="img" aria-label={`Training controls on ${task.toLowerCase()}`} onMouseLeave={() => setHovered(null)}>
    <title>{`Training controls on ${task.toLowerCase()}`}</title>
    <text x="34" y="30" className="research-chart-title">Training controls</text>
    {ticks.map(v => <g key={v}><line x1={X(v)} x2={X(v)} y1={T - 15} y2={B + 15} className="chart-grid" />
      <text x={X(v)} y={B + 41} textAnchor="middle" className="chart-tick">{v}%</text></g>)}
    {names.map((name, index) => {
      const points = rows.filter(row => row.condition === name);
      const y = T + index * (B - T) / (names.length - 1);
      const color = name.startsWith('Loop') ? ELECTRIC : WHITE;
      const mean = points.reduce((sum, row) => sum + row.accuracy_pct, 0) / points.length;
      const publishedMean = points[0].published_mean_pct;
      return <g key={name}>
        <text x={L - 20} y={y + 4} textAnchor="end" className="chart-tick">{name}</text>
        <g className="loop-hit-target" tabIndex={0}
          onMouseEnter={() => setHovered({ condition: name, value: publishedMean, mean: publishedMean, color, x: X(mean), y })}
          onFocus={() => setHovered({ condition: name, value: publishedMean, mean: publishedMean, color, x: X(mean), y })}
          onBlur={() => setHovered(null)}
        >
          <line x1={X(mean)} x2={X(mean)} y1={y - 17} y2={y + 17} stroke={INK} strokeWidth="5" />
          <line x1={X(mean)} x2={X(mean)} y1={y - 17} y2={y + 17} stroke={color} strokeWidth="2.8" />
          <rect x={X(mean) - 9} y={y - 19} width="18" height="38" fill="transparent" />
        </g>
        {points.map((p, i) => {
          const py = y + (i - 2) * 5;
          const isActive = hovered?.condition === name && hovered?.seed === p.seed;
          return <g key={p.seed} className="loop-hit-target" tabIndex={0}
            onMouseEnter={() => setHovered({ condition: name, seed: p.seed, value: p.accuracy_pct, mean: publishedMean, color, x: X(p.accuracy_pct), y: py })}
            onFocus={() => setHovered({ condition: name, seed: p.seed, value: p.accuracy_pct, mean: publishedMean, color, x: X(p.accuracy_pct), y: py })}
            onBlur={() => setHovered(null)}
          >
            <Marker x={X(p.accuracy_pct)} y={py} color={color} active={isActive}
              title={`${name} · seed ${p.seed} · accuracy ${p.accuracy_pct.toFixed(1)}%`} />
            <circle cx={X(p.accuracy_pct)} cy={py} r="10" fill="transparent" />
          </g>;
        })}
        <text x="844" y={y + 4} className="chart-tick">{publishedMean.toFixed(1)}%</text>
      </g>;
    })}
    {hovered && <ChartTooltip
      x={hovered.x}
      y={hovered.y}
      width={205}
      height={B + 15}
      plotLeft={L}
      plotRight={R}
      plotTop={T - 20}
      heading={hovered.condition}
      rows={hovered.seed
        ? [
            { label: `Seed ${hovered.seed}`, value: `${hovered.value.toFixed(1)}%`, color: hovered.color },
            { label: 'Mean of 5 runs', value: `${hovered.mean.toFixed(1)}%` },
          ]
        : [
            { label: 'Mean of 5 runs', value: `${hovered.mean.toFixed(1)}%`, color: hovered.color },
          ]}
    />}
    <text x={(L + R) / 2} y="455" textAnchor="middle" className="chart-label">ACCURACY AT UNSEEN HOPS 4–6</text>
  </svg>;
}

function ParetoChart({ task, includeBanks = true, sharedXAxis = false }: { task: Task; includeBanks?: boolean; sharedXAxis?: boolean }) {
  type ParetoItem = {
    id: string;
    name: string;
    detail: string;
    ms: number;
    accuracy: number;
    color: string;
    shape: Series['shape'];
    passes?: number;
  };
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  useEffect(() => { setHoveredId(null); }, [task, includeBanks]);

  const W = 900, H = 470, L = 82, R = 858, T = 100, B = 382;
  const isDed = task === 'Deduction';
  const xDomain: [number, number] = sharedXAxis ? [15, 78] : (isDed ? [18, 78] : [14, 62]);
  const yDomain: [number, number] = isDed ? [68, 92] : [50, 76];
  const xTicks = sharedXAxis ? [20, 30, 40, 50, 60, 70] : (isDed ? [20, 30, 40, 50, 60, 70] : [15, 25, 35, 45, 55]);
  const yTicks = isDed ? [70, 75, 80, 85, 90] : [50, 55, 60, 65, 70, 75];
  const X = (v: number) => L + (v - xDomain[0]) / (xDomain[1] - xDomain[0]) * (R - L);
  const Y = (v: number) => B - (v - yDomain[0]) / (yDomain[1] - yDomain[0]) * (B - T);

  const loopItems: ParetoItem[] = (isDed
    ? loopStudyData.depthCost.map(r => ({ passes: r.passes_k, ms: r.ms_per_question_batch16, accuracy: r.unseen_hops_accuracy_pct }))
    : loopStudyData.effort.map(r => ({ passes: r.passes, ms: r.msPerQuestion, accuracy: r.accuracy }))
  ).map(r => ({
    id: `loop-${r.passes}`,
    name: `Trained loop (${r.passes} ${r.passes === 1 ? 'pass' : 'passes'})`,
    detail: `${r.ms.toFixed(1)} ms`,
    ms: r.ms,
    accuracy: r.accuracy,
    color: ELECTRIC,
    shape: 'circle',
    passes: r.passes,
  }));

  const baselines: ParetoItem[] = loopStudyData.paretoBaselines[task]
    .filter(b => includeBanks || !b.name.startsWith('Banks'))
    .map(b => ({
      id: `base-${b.name}`,
      name: b.name,
      detail: `${b.msPerQuestion.toFixed(1)} ms`,
      ms: b.msPerQuestion,
      accuracy: b.accuracy,
      color: WHITE,
      shape: b.shape as Series['shape'],
    }));

  const allItems = [...baselines, ...loopItems];
  const loopPath = loopItems.map((p, i) => `${i ? 'L' : 'M'}${X(p.ms)} ${Y(p.accuracy)}`).join(' ');

  const passOffset = (passes: number): [number, number, 'start' | 'middle' | 'end'] => {
    if (isDed) {
      if (passes === 1) return [0, 19, 'middle'];
      if (passes === 2) return [10, 16, 'start'];
      if (passes === 4) return [-8, -11, 'end'];
      if (passes === 8) return [0, -13, 'middle'];
      if (passes === 12) return [8, -11, 'start'];
      return [10, 4, 'start'];
    }
    if (passes === 1) return [0, 19, 'middle'];
    if (passes === 2) return [6, 18, 'start'];
    if (passes === 4) return [0, 19, 'middle'];
    if (passes === 8) return [0, -13, 'middle'];
    if (passes === 12) return [8, -11, 'start'];
    return [0, -13, 'middle'];
  };

  const legendItems = [
    { name: 'Trained loop (1 to 16 passes)', color: ELECTRIC, shape: 'circle' as Series['shape'], line: true },
    ...baselines.map(b => ({ name: b.name, color: WHITE, shape: b.shape, line: false })),
  ];

  const primary = hoveredId ? allItems.find(item => item.id === hoveredId) ?? null : null;
  const nearby = primary
    ? allItems.filter(item => Math.hypot(X(item.ms) - X(primary.ms), Y(item.accuracy) - Y(primary.accuracy)) < 14)
    : [];

  return <svg className="research-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Accuracy against measured latency" onMouseLeave={() => setHoveredId(null)}>
    <title>Accuracy against measured latency</title>
    <desc>Hover or focus any point to read exact latency and accuracy.</desc>
    <text x="34" y="30" className="research-chart-title">
      {isDed ? 'Accuracy against latency (deduction, final split 2)' : 'Accuracy against latency (comparison, development split)'}
    </text>
    {yTicks.map(v => <g key={`y-${v}`}><line x1={L} x2={R} y1={Y(v)} y2={Y(v)} className="chart-grid" />
      <text x={L - 12} y={Y(v) + 4} textAnchor="end" className="chart-tick">{v}%</text></g>)}
    {xTicks.map(v => <g key={`x-${v}`}><line x1={X(v)} x2={X(v)} y1={T} y2={B} className="chart-grid" />
      <text x={X(v)} y={B + 23} textAnchor="middle" className="chart-tick">{v}</text></g>)}
    <line x1={L} x2={R} y1={B} y2={B} className="chart-axis" />
    {legendItems.map((item, index) => <g key={item.name} transform={`translate(${L + (index % 2) * 370} ${index < 2 ? 56 : 80})`}>
      {item.line && <>
        <line x1="0" x2="24" y1="0" y2="0" stroke={INK} strokeWidth="5" />
        <line x1="0" x2="24" y1="0" y2="0" stroke={item.color} strokeWidth="2.8" />
      </>}
      <Marker x={12} y={0} color={item.color} shape={item.shape} title={item.name} />
      <text x="33" y="4" className="chart-legend">{item.name}</text>
    </g>)}
    <path d={loopPath} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d={loopPath} fill="none" stroke={ELECTRIC} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    {baselines.map(item => {
      const isActive = nearby.some(n => n.id === item.id);
      return <g key={item.id} className="loop-hit-target" tabIndex={0}
        onMouseEnter={() => setHoveredId(item.id)}
        onFocus={() => setHoveredId(item.id)}
        onBlur={() => setHoveredId(null)}
      >
        <Marker x={X(item.ms)} y={Y(item.accuracy)} color={item.color} shape={item.shape} active={isActive}
          title={`${item.name} · ${item.ms.toFixed(1)} ms · ${item.accuracy.toFixed(1)}%`} />
        <circle cx={X(item.ms)} cy={Y(item.accuracy)} r="12" fill="transparent" />
      </g>;
    })}
    {loopItems.map(item => {
      const isActive = nearby.some(n => n.id === item.id);
      const [dx, dy, anchor] = passOffset(item.passes!);
      return <g key={item.id} className="loop-hit-target" tabIndex={0}
        onMouseEnter={() => setHoveredId(item.id)}
        onFocus={() => setHoveredId(item.id)}
        onBlur={() => setHoveredId(null)}
      >
        <Marker x={X(item.ms)} y={Y(item.accuracy)} color={item.color} shape={item.shape} active={isActive}
          title={`${item.name} · ${item.ms.toFixed(1)} ms · ${item.accuracy.toFixed(1)}%`} />
        <text x={X(item.ms) + dx} y={Y(item.accuracy) + dy} textAnchor={anchor} className="chart-reference-label">K={item.passes}</text>
        <circle cx={X(item.ms)} cy={Y(item.accuracy)} r="14" fill="transparent" />
      </g>;
    })}
    {primary && <ChartTooltip
      x={X(primary.ms)}
      y={Y(primary.accuracy)}
      width={230}
      height={B}
      plotLeft={L}
      plotRight={R}
      plotTop={T}
      heading={nearby.length > 1 ? `Around ${primary.ms.toFixed(1)} ms per question` : `${primary.ms.toFixed(1)} ms per question`}
      rows={nearby.map(item => ({
        label: item.name,
        value: `${item.accuracy.toFixed(1)}%`,
        color: item.color,
      }))}
    />}
    <text x={(L + R) / 2} y="447" textAnchor="middle" className="chart-label">MILLISECONDS PER QUESTION (BATCH 16)</text>
    <text transform={`translate(22 ${(T + B) / 2}) rotate(-90)`} textAnchor="middle" className="chart-label">ACCURACY</text>
  </svg>;
}

function ScaleComputeChart() {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const W = 900, H = 470, L = 82, R = 858, T = 104, B = 382;
  const xDomain: [number, number] = [0.2, 3.85];
  const yDomain: [number, number] = [46, 74];
  const xTicks = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5];
  const yTicks = [50, 55, 60, 65, 70];
  const X = (v: number) => L + (v - xDomain[0]) / (xDomain[1] - xDomain[0]) * (R - L);
  const Y = (v: number) => B - (v - yDomain[0]) / (yDomain[1] - yDomain[0]) * (B - T);

  const models = ['2B', '4B', '9B'] as const;
  const shapeFor = (passes: number): Series['shape'] => passes === 1 ? 'square' : passes === 8 ? 'diamond' : 'circle';
  const colorFor = (model: string) => model === '4B' ? ELECTRIC : WHITE;
  const labelPos: Record<string, { x: number; y: number; anchor: 'start' | 'middle' | 'end' }> = {
    '2B': { x: X(0.83), y: Y(58.3) + 22, anchor: 'middle' },
    '4B': { x: X(1.88), y: Y(69.3) - 16, anchor: 'middle' },
    '9B': { x: X(3.63), y: Y(67.2) - 16, anchor: 'middle' },
  };

  const active = hoveredKey
    ? loopStudyData.scaleCompute.find(r => `${r.model}-${r.passes}` === hoveredKey) ?? null
    : null;

  return <svg className="research-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Accuracy against estimated forward compute across 2B, 4B, and 9B models" onMouseLeave={() => setHoveredKey(null)}>
    <title>Accuracy against estimated forward compute across 2B, 4B, and 9B models</title>
    <desc>Hover or focus any point to inspect exact accuracy and estimated compute.</desc>
    <text x="34" y="30" className="research-chart-title">Accuracy against estimated compute (2B, 4B, and 9B)</text>
    {yTicks.map(v => <g key={`y-${v}`}><line x1={L} x2={R} y1={Y(v)} y2={Y(v)} className="chart-grid" />
      <text x={L - 12} y={Y(v) + 4} textAnchor="end" className="chart-tick">{v}%</text></g>)}
    {xTicks.map(v => <g key={`x-${v}`}><line x1={X(v)} x2={X(v)} y1={T} y2={B} className="chart-grid" />
      <text x={X(v)} y={B + 23} textAnchor="middle" className="chart-tick">{v.toFixed(1)}×</text></g>)}
    <line x1={L} x2={R} y1={Y(50)} y2={Y(50)} className="chart-reference" />
    <text x={R - 4} y={Y(50) + 17} textAnchor="end" className="chart-reference-label">Chance</text>
    <line x1={L} x2={R} y1={B} y2={B} className="chart-axis" />

    <g transform={`translate(${L} 56)`}>
      <Marker x={10} y={0} color={WHITE} shape="square" title="One-pass" />
      <text x="26" y="4" className="chart-legend">One-pass fine-tune</text>
      <Marker x={210} y={0} color={WHITE} shape="circle" title="Loop 4 passes" />
      <text x="226" y="4" className="chart-legend">Loop 4 passes</text>
      <Marker x={390} y={0} color={WHITE} shape="diamond" title="Loop 8 passes" />
      <text x="406" y="4" className="chart-legend">Loop 8 passes</text>
    </g>
    <g transform={`translate(${L} 80)`}>
      <line x1="0" x2="22" y1="0" y2="0" stroke={INK} strokeWidth="5" />
      <line x1="0" x2="22" y1="0" y2="0" stroke={ELECTRIC} strokeWidth="2.8" />
      <text x="31" y="4" className="chart-legend">JevK5-4B</text>
      <line x1="150" x2="172" y1="0" y2="0" stroke={INK} strokeWidth="5" />
      <line x1="150" x2="172" y1="0" y2="0" stroke={WHITE} strokeWidth="2.8" />
      <text x="181" y="4" className="chart-legend">JevK5-2B and 9B</text>
      <line x1="340" x2="362" y1="0" y2="0" stroke={WHITE} strokeWidth="2" strokeDasharray="5 4" />
      <text x="371" y="4" className="chart-legend">Separate checkpoint</text>
    </g>

    {models.map(model => {
      const pts = loopStudyData.scaleCompute.filter(r => r.model === model);
      const [p1, p4, p8] = pts;
      const color = colorFor(model);
      const pos = labelPos[model];
      return <g key={model}>
        <line x1={X(p1.compute)} y1={Y(p1.accuracy)} x2={X(p4.compute)} y2={Y(p4.accuracy)} stroke={INK} strokeWidth="5" strokeDasharray="6 5" strokeLinecap="round" />
        <line x1={X(p1.compute)} y1={Y(p1.accuracy)} x2={X(p4.compute)} y2={Y(p4.accuracy)} stroke={color} strokeWidth="2.4" strokeDasharray="6 5" strokeLinecap="round" />
        <line x1={X(p4.compute)} y1={Y(p4.accuracy)} x2={X(p8.compute)} y2={Y(p8.accuracy)} stroke={INK} strokeWidth="5" strokeLinecap="round" />
        <line x1={X(p4.compute)} y1={Y(p4.accuracy)} x2={X(p8.compute)} y2={Y(p8.accuracy)} stroke={color} strokeWidth="2.8" strokeLinecap="round" />
        <text x={pos.x} y={pos.y} textAnchor={pos.anchor} className="chart-label">JevK5-{model}</text>
        {pts.map(p => {
          const key = `${p.model}-${p.passes}`;
          const isActive = hoveredKey === key;
          const label = p.passes === 1 ? 'One-pass' : `Loop ${p.passes} passes`;
          return <g key={key} className="loop-hit-target" tabIndex={0}
            onMouseEnter={() => setHoveredKey(key)}
            onFocus={() => setHoveredKey(key)}
            onBlur={() => setHoveredKey(null)}
          >
            <Marker x={X(p.compute)} y={Y(p.accuracy)} color={color} shape={shapeFor(p.passes)} active={isActive}
              title={`JevK5-${p.model} · ${label} · ${p.compute.toFixed(2)}x · ${p.accuracy.toFixed(1)}%`} />
            <circle cx={X(p.compute)} cy={Y(p.accuracy)} r="14" fill="transparent" />
          </g>;
        })}
      </g>;
    })}

    {active && <ChartTooltip
      x={X(active.compute)}
      y={Y(active.accuracy)}
      width={225}
      height={B}
      plotLeft={L}
      plotRight={R}
      plotTop={T}
      heading={`JevK5-${active.model} (${active.passes === 1 ? 'One-pass' : `Loop ${active.passes} passes`})`}
      rows={[
        { label: 'Accuracy', value: `${active.accuracy.toFixed(1)}%`, color: colorFor(active.model) },
        { label: 'Est. compute', value: `${active.compute.toFixed(2)}× 4B` },
      ]}
    />}
    <text x={(L + R) / 2} y="447" textAnchor="middle" className="chart-label">ESTIMATED FORWARD COMPUTE (× 4B ONE-PASS)</text>
    <text transform={`translate(22 ${(T + B) / 2}) rotate(-90)`} textAnchor="middle" className="chart-label">ACCURACY</text>
  </svg>;
}

const FIGURE_CAPTIONS: Record<View, string> = {
  hops: 'Shading marks the hop counts used in training, 1–3. The model was trained with 4 passes through its repeated blocks.',
  runs: 'Each gain compares four and eight passes with the same trained weights. All 19 training runs improved.',
  controls: 'Points show individual runs and vertical bars show their means.',
  depth_cost: 'Accuracy and time as the number of inference passes changes.',
  mechanism: 'When predictions settle and where the answer becomes readable.',
  banks: 'Development-split accuracy for the shared loop and separate adapter banks past four training passes.',
  effort: 'The loop was trained with four passes. Switch to latency to see accuracy against measured time per question.',
  pareto: 'Accuracy at unseen hops 4–6 against measured latency per question on one A100.',
  scale: 'Accuracy at unseen hops 4–6 on the same 1,800 held-out comparison questions across 2B, 4B, and 9B models against estimated forward compute.',
};
const FIGURE_NOTES: Record<View, string> = {
  hops: 'Second held-out test splits for comparison and deduction, with 300 balanced questions per hop averaged over five training runs. Chance accuracy is 50 percent.',
  runs: 'The average view uses the reported per-run gains, rounded to one decimal place. The 19 runs cover five groups of tasks and model sizes. Reused checkpoints enter once. The pooled mean gain is 4.0 percentage points with a post-hoc 95 percent interval from 3.0 to 5.0 points.',
  controls: 'Each condition has five training runs on its second final split, evaluated at hops 4–6. The four-pass and eight-pass loop rows use paired checkpoints.',
  depth_cost: 'The deduction sweep uses five fresh runs on the second final split. Timing is measured per question in batches of 16 on one A100 after one warmup batch. The full pass-count sweep is secondary.',
  mechanism: 'These are comparison development analyses. Settling counts use questions that settle after pass one across three runs. Probe results use graph-grouped cross-validation for one Loop checkpoint, seed 20261019, on its first pass.',
  banks: 'Development data from three runs, evaluated at hops 4–6. The checkpoints were trained with four passes. Beyond those passes, adapter banks are cycled or the last bank is repeated.',
  effort: 'Comparison development data from three training runs. Accuracy is averaged over the 600 questions at hops 4–6 in the 1,200-question development set. The separate one-pass fine-tune scores 63.2 percent at 17.8 ms per question. Time is measured per question in batches of 16 on one A100.',
  pareto: 'Deduction uses five fresh runs on the second held-out split, while comparison uses three runs on the development split. All latencies are measured per question in batches of 16 on one A100 after a warmup batch, with peak memory nearly flat (8.85 to 8.89 GiB on deduction and 8.62 to 8.68 GiB on comparison).',
  scale: 'Final split 1 comparison questions (300 per hop, 3 training runs per model). Compute is estimated from each model layer geometry counting blocks 9–12 on each extra pass, which runs about 8 to 12 percent below measured A100 latency on 4B because it omits adapter and gate overhead. Dashed segments connect the separate one-pass fine-tune to the four-pass loop, while solid segments connect four and eight passes of the same checkpoint. Cross-size comparisons were not pre-registered and blocks 9–12 were not re-searched on 2B or 9B.',
};

export function LoopStudyChart({ view, figureNumber = 1 }: { view: View; figureNumber?: number }) {
  const [task, setTask] = useState<Task>(view === 'pareto' ? 'Deduction' : 'Comparison');
  const [metric, setMetric] = useState('accuracy');
  const [analysis, setAnalysis] = useState('settling');
  let content: ReactNode;
  if (view === 'hops') {
    const names = [...new Set(loopStudyData.hops.filter(row => row.task === task).map(row => row.condition))];
    const series: Series[] = names.map(name => ({ name, color: name.includes('8 passes') ? ELECTRIC : WHITE,
      dash: name.includes('4 passes') ? '8 6' : name.includes('all blocks') ? '3 5' : undefined,
      shape: name.includes('8 passes') ? 'diamond' : name.includes('all blocks') ? 'square' : 'circle',
      points: loopStudyData.hops.filter(row => row.task === task && row.condition === name).map(row => ({ x: row.hops, value: row.accuracy_pct })) }));
    content = <LineChart title="Accuracy by hop count"
      xLabel="Question hop count" yLabel="Accuracy" series={series} domain={[44, 103]} ticks={[50, 60, 70, 80, 90, 100]} xTicks={[1, 2, 3, 4, 5, 6]}
      trainedRange={[1, 3.5]} />;
  } else if (view === 'runs') content = <RunChart />;
  else if (view === 'controls') content = <ControlChart task={task} />;
  else if (view === 'pareto') content = <ParetoChart task={task} includeBanks sharedXAxis />;
  else if (view === 'scale') content = <ScaleComputeChart />;
  else if (view === 'banks') {
    const rows = loopStudyData.bankReuse.filter(row => row.task === task);
    const names = [...new Set(rows.map(row => row.arm))];
    const series: Series[] = names.map(name => ({ name, color: name === 'Shared loop' ? ELECTRIC : WHITE,
      dash: name === 'Banks cycling' ? '8 6' : name === 'Banks repeating last' ? '3 5' : undefined,
      shape: name === 'Banks repeating last' ? 'square' : 'circle',
      points: rows.filter(row => row.arm === name).map(row => ({ x: row.passes, value: row.accuracy })) }));
    content = <LineChart title={task === 'Comparison' ? 'Accuracy past four passes (comparison, development split)' : 'Accuracy past four passes (deduction, development split)'}
      xLabel="Inference passes, K" yLabel="Accuracy" series={series} domain={task === 'Comparison' ? [60, 80] : [80, 95]}
      ticks={task === 'Comparison' ? [60, 65, 70, 75, 80] : [80, 85, 90, 95]} xTicks={[4, 5, 6, 8]} passLine={4} />;
  }
  else if (view === 'effort') {
    content = metric === 'cost'
      ? <ParetoChart task="Comparison" includeBanks={false} />
      : <LineChart title="Accuracy by inference passes"
          xLabel="Inference passes" yLabel="Accuracy"
          series={[{ name: 'Trained loop', color: ELECTRIC, points: loopStudyData.effort.map(row => ({ x: row.passes, value: row.accuracy, extra: `${row.msPerQuestion.toFixed(1)} ms` })) }]}
          domain={[45, 80]} ticks={[50, 60, 70, 80]} xTicks={[1, 2, 4, 8, 12, 16]} passLine={4}
          reference={{ value: 63.2, label: 'One-pass fine-tune', placement: 'below', align: 'afterPass' }} />;
  }
  else if (view === 'depth_cost') {
    const cost = metric === 'cost';
    const series: Series[] = cost ? [{ name: 'Measured time · batch 16', color: ELECTRIC,
      points: loopStudyData.depthCost.map(row => ({ x: row.passes_k, value: row.ms_per_question_batch16 })) }] : [
      { name: 'Unseen hops 4–6', color: ELECTRIC, points: loopStudyData.depthCost.map(row => ({ x: row.passes_k, value: row.unseen_hops_accuracy_pct })) },
      { name: 'Trained hops 1–3', color: WHITE, dash: '8 6', points: loopStudyData.depthCost.map(row => ({ x: row.passes_k, value: row.trained_hops_accuracy_pct })) },
    ];
    content = <LineChart title={cost ? 'Time per question' : 'Accuracy by pass count'}
      xLabel="Inference passes, K" yLabel={cost ? 'Milliseconds per question' : 'Accuracy'} series={series} domain={cost ? [0, 85] : [65, 103]}
      ticks={cost ? [0, 20, 40, 60, 80] : [70, 80, 90, 100]} xTicks={[1, 2, 4, 8, 12, 16]} passLine={4}
      reference={cost ? undefined : { value: 75.3, label: 'One-pass fine-tune', placement: 'below', align: 'afterPass' }} />;
  } else {
    const settling = analysis === 'settling';
    content = <LineChart title={settling ? 'Settling pass by hop count' : 'Answer-probe accuracy by block'}
      xLabel={settling ? 'Question hop count' : 'Decoder block'} yLabel={settling ? 'Mean settling pass count' : 'Linear probe accuracy (%)'}
      series={settling ? [{ name: 'Questions settling after pass 1', color: ELECTRIC, points: loopStudyData.settling.map(row => ({ x: row.hops, value: row.mean_settling_pass_count })) }] : [
        { name: 'Trained hops 1–3', color: WHITE, dash: '8 6', points: loopStudyData.probes.map(row => ({ x: row.decoder_block, value: row.trained_hops_probe_accuracy_pct })) },
        { name: 'Unseen hops 4–6', color: ELECTRIC, points: loopStudyData.probes.map(row => ({ x: row.decoder_block, value: row.unseen_hops_probe_accuracy_pct })) },
      ]} domain={settling ? [3.7, 8.2] : [40, 104]} ticks={settling ? [4, 5, 6, 7, 8] : [40, 50, 60, 70, 80, 90, 100]}
      xTicks={settling ? [3, 4, 5, 6] : [1, 8, 12, 16, 24, 32]} trainedRange={settling ? undefined : [9, 12]}
      reference={settling ? { value: 4, label: 'Four training passes', placement: 'above', align: 'right' } : { value: 50, label: 'Chance', placement: 'below', align: 'right' }} />;
  }
  return <ResearchFigure caption={`Figure ${figureNumber}. ${FIGURE_CAPTIONS[view]}`} notes={FIGURE_NOTES[view]} label={view === 'runs' ? 'Gains across training runs' : `Loop study ${view.replace('_', ' ')}`}>
    <div className="research-controls">
      {(view === 'hops' || view === 'controls' || view === 'banks' || view === 'pareto') && <ChoiceGroup label="Task" value={task} options={view === 'pareto' ? [["Deduction", "Deduction"], ["Comparison", "Comparison"]] : [["Comparison", "Comparison"], ["Deduction", "Deduction"]]} onChange={value => setTask(value as Task)} />}
      {view === 'effort' && <ChoiceGroup label="View" value={metric} options={[["accuracy", "By passes"], ["cost", "By latency"]]} onChange={setMetric} />}
      {view === 'depth_cost' && <ChoiceGroup label="Measure" value={metric} options={[["accuracy", "Accuracy"], ["cost", "Measured time"]]} onChange={setMetric} />}
      {view === 'mechanism' && <ChoiceGroup label="Analysis" value={analysis} options={[["settling", "Settling across passes"], ["readout", "Answer readout"]]} onChange={setAnalysis} />}
    </div>
    {content}
  </ResearchFigure>;
}

export function LoopArchitecture() {
  const [passes, setPasses] = useState(8);
  const id = useId().replace(/:/g, '');
  const marker = `loop-arrow-${id}`;
  return <figure className="model-diagram loop-architecture" aria-labelledby={`loop-title-${id}`}>
    <figcaption id={`loop-title-${id}`}>Figure 2. Loop over blocks 9–12 in JevK5-4B</figcaption>
    <div className="stack-controls" role="group" aria-label="Loop pass count">
      {[4, 8].map(k => <button key={k} type="button" aria-pressed={passes === k} onClick={() => setPasses(k)}>{k === 4 ? 'Four trained passes' : 'Eight inference passes'}</button>)}
    </div>
    <div className="inference-visual-scroll">
      <svg className="inference-visual" viewBox="0 0 1000 400" role="img" aria-labelledby={`loop-svg-title-${id} loop-svg-desc-${id}`}>
        <title id={`loop-svg-title-${id}`}>A gated loop over blocks 9 to 12 of JevK5-4B</title>
        <desc id={`loop-svg-desc-${id}`}>Blocks 1 to 8 and 13 to 32 run once. A complete hybrid unit of three Gated DeltaNet blocks and one attention block runs {passes} times. The first pass applies F. Later passes use the gated update G with shared adapters.</desc>
        <defs><marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="currentColor" /></marker></defs>
        <text x="20" y="25" className="inference-heading">JevK5-4B</text>
        <text x="20" y="53" className="inference-small">32 decoder blocks</text>
        <rect x="20" y="91" width="105" height="46" className="inference-input" /><text x="72" y="119" textAnchor="middle" className="inference-text">Prompt</text>
        <rect x="159" y="91" width="132" height="46" className="inference-input" /><text x="225" y="119" textAnchor="middle" className="inference-text">Blocks 1–8</text>
        {[0, 1, 2, 3].map(i => <g key={i}><rect x={329 + i * 77} y="91" width="77" height="46" className="loop-unit-block" />
          <text x={367.5 + i * 77} y="119" textAnchor="middle" className="loop-unit-text">{i === 3 ? 'Attn' : 'DeltaNet'}</text>
          <text x={367.5 + i * 77} y="157" textAnchor="middle" className="inference-small">{9 + i}</text></g>)}
        <text x="483" y="77" textAnchor="middle" className="loop-unit-label">Repeated unit</text>
        <rect x="674" y="91" width="168" height="46" className="inference-input" /><text x="758" y="119" textAnchor="middle" className="inference-text">Blocks 13–32</text>
        <rect x="882" y="91" width="98" height="46" className="inference-input" /><text x="931" y="119" textAnchor="middle" className="inference-text">A / B</text>
        {[[127, 157], [293, 327], [639, 672], [844, 880]].map(([a, b]) => <path key={a} d={`M${a} 114H${b}`} className="inference-wire" markerEnd={`url(#${marker})`} />)}
        <text x="20" y="213" className="inference-heading">Passes through blocks 9–12</text>
        {Array.from({ length: passes }, (_, index) => {
          const step = 960 / passes, x = 20 + index * step, w = step - 18;
          return <g key={index}><text x={x + w / 2} y="245" textAnchor="middle" className="inference-small">Pass {index + 1}</text>
            <rect x={x} y="258" width={w} height="47" className={index < 4 ? 'loop-trained-pass' : 'loop-extra-pass'} />
            <text x={x + w / 2} y="287" textAnchor="middle" className="inference-text">{index === 0 ? 'F(h)' : 'G(h)'}</text>
            {index < passes - 1 && <path d={`M${x + w + 2} 282H${x + step - 3}`} className="inference-wire" markerEnd={`url(#${marker})`} />}</g>;
        })}
        <line x1="20" x2={passes === 4 ? 962 : 482} y1="329" y2="329" className="inference-wire" />
        <text x={passes === 4 ? 491 : 251} y="354" textAnchor="middle" className="inference-small">Four passes during training</text>
        {passes === 8 && <><line x1="500" x2="962" y1="329" y2="329" className="inference-wire" />
          <text x="731" y="354" textAnchor="middle" className="inference-small">Four additional inference passes</text></>}
        <text x="20" y="389" className="inference-small">Pass 1 runs normally. Later passes scale each update by the learned gate and shared adapter.</text>
      </svg>
    </div>
  </figure>;
}
