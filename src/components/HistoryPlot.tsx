import { useState } from "react";
import { useWidth } from "./useWidth";

export type Point = { date: string; values: (number | null)[] };
export type Plot = { rows: Point[]; labels: string[]; unit: string; title: string; digits: number };
const inks = ["#006853", "#b14926", "#4468a4"];
export function amount(v: number | null, digits = 1) {
  return v == null ? "—" : v.toLocaleString("en-CA", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export default function HistoryPlot({ plot }: { plot: Plot }) {
  const { rows, labels, unit, title, digits } = plot;
  const [ref, w] = useWidth<HTMLDivElement>(520);
  const [pinned, setPinned] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const numbers = rows.flatMap(r => r.values).filter((n): n is number => n !== null && Number.isFinite(n));
  if (!numbers.length) return <p>No observations for this period.</p>;
  const last = rows.length - 1, at = Math.min(hover ?? pinned ?? last, last);
  const top = Math.max(...numbers, 0), bottom = Math.min(...numbers, 0);
  const guess = (top - bottom || 1) / 4, power = 10 ** Math.floor(Math.log10(guess));
  const step = ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(v => v * power >= guess) || 10) * power;
  const low = Math.floor(bottom / step), high = Math.max(low + 1, Math.ceil(top / step));
  const tick = (v: number) => (v * step).toLocaleString("en-CA", { maximumFractionDigits: 3 });
  // Intermediate labels can be wider than both endpoints (e.g. 4.5 between 0 and 6).
  const ticks = Array.from({ length: high-low+1 }, (_,i) => i+low);
  const left = 18 + Math.max(...ticks.map(k => tick(k).length)) * 8, right = w - 12;
  const h = w < 425 ? 174 : 208;
  const x = (i: number) => last === 0 ? (left + right) / 2 : left + (right - left) * i / last;
  const y = (n: number) => 10 + (h - 20) * (high - n / step) / (high - low);
  const row = rows[at];
  const describe = [row.date, ...labels.map((label,j) => label + " " + amount(row.values[j], digits))].join(", ");
  return <div className="history" ref={ref}>
    <div className="figure-title"><b>{title}</b><span>{unit}</span></div>
    <div className="plot-key">
      {labels.map((l,j) => <span key={l}><i style={{ borderColor: inks[j], borderTopStyle: j === 1 ? "dashed" : j === 2 ? "dotted" : "solid" }} />{l} <b>{amount(row.values[j], digits)}</b></span>)}
      <time>{row.date}</time>
    </div>
    <svg className="history-svg" width="100%" preserveAspectRatio="none" height={h + 23} viewBox={"0 0 " + w + " " + (h + 23)}
      role="img" aria-label={title + ". " + unit + ". " + describe}
      onPointerMove={e => {
        const box = e.currentTarget.getBoundingClientRect();
        const mark = Math.min(last, Math.max(0, Math.round(((e.clientX - box.left) * w / box.width - left) * last / (right - left))));
        if (e.pointerType === "mouse") setHover(mark); else setPinned(mark);
      }} onPointerLeave={e => { if (e.pointerType === "mouse") setHover(null); }}>
      {ticks.map(k => <g key={k} transform={"translate(0 " + y(k*step) + ")"}>
        <line x1={left} x2={right} stroke={k ? "#dce4dd" : "#81928c"} strokeDasharray={k ? "3 3" : ""} />
        <text x={left-9} y="4" textAnchor="end">{tick(k)}</text>
      </g>)}
      {labels.map((label,j) => {
        let move = true;
        const d = rows.map((r,i) => {
          const v = r.values[j];
          if (v == null) { move = true; return ""; }
          const next = (move ? "M" : "L") + x(i) + "," + y(v);
          move = false;
          return next;
        }).join(" ");
        return <g key={label} fill={inks[j]}>
          <path d={d} stroke={inks[j]} fill="none" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={["","6 5","1 5"][j]} />
          {rows.map(({values},i) => values[j] != null && (rows.length < 16 || (rows[i-1]?.values[j] == null && rows[i+1]?.values[j] == null)) &&
            <circle key={i} cx={x(i)} cy={y(values[j])} r="2.7" />)}
        </g>;
      })}
      <path d={"M" + x(at) + ",4 V" + (h-7)} stroke="#6d7875" strokeDasharray="3 4" />
      {row.values.map((v,j) => v != null && <circle key={j} cx={x(at)} cy={y(v)} r="5" stroke="white" strokeWidth="2" fill={inks[j]} />)}
      {[...new Set([0, ...(w > 420 && last > 3 ? [Math.floor(last / 2)] : []), last])].map(i =>
        <text key={i} x={x(i)} y={h+14} textAnchor={last === 0 ? "middle" : i === 0 ? "start" : i === last ? "end" : "middle"}>{rows[i].date}</text>)}
    </svg>
    {last > 0 && <label className="trace"><span>Explore dates</span>
      <input aria-label="Explore dates" type="range" min={0} max={last} value={at} aria-valuetext={describe + ", " + unit}
        onChange={e => { setHover(null); setPinned(+e.target.value); }} /></label>}
    <details className="plot-table">
      <summary>View {rows.length} observations as a table</summary>
      <div className="table-scroll"><table><caption>{title} · {unit}</caption>
        <thead><tr><th scope="col">Period</th>{labels.map(l => <th key={l} scope="col">{l}</th>)}</tr></thead>
        <tbody>{[...rows].reverse().map(r => <tr key={r.date}><th scope="row">{r.date}</th>
          {r.values.map((n,j) => <td key={j}>{amount(n,digits)}</td>)}</tr>)}</tbody>
      </table></div>
    </details>
  </div>;
}
