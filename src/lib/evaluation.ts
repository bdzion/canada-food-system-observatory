export type Key = "food" | "inputs" | "rail";
export type Row = {at:string;target:string;reading:number;low:number;high:number;score:number;basis:string;
  level:boolean;pace:boolean;observed:number;reference:number;change:number;prior:number|null};
export type Pair = {key:Key;indicator:string;sources:string[];horizon:number;down:boolean;span:number;
  rows:Row[];omitted:{baseline:number;target:number;pending:number};lastSignal:string;lastOutcome:string};
export type Release = {release_id:string;generated_at:string;method:number;high:number;weight:number;years:number;cases:Pair[]};

export const rules = {both:"Both checks",level:"Level alone",pace:"Pace alone",either:"Either check"};
export type Rule = keyof typeof rules;
export const options = Object.keys(rules) as Rule[];
export const outcomes = {hit:"Hit", miss:"Miss", falseAlarm:"False alarm", quiet:"Correct negative"};
export type Grade = keyof typeof outcomes;
export const marks = {hit:"H",miss:"M",falseAlarm:"F",quiet:"·"};
export const adverse = (change:number,cut:number,down:boolean) => (down ? -change : change) >= cut;
export function warning(r: Row, rule:Rule) {
  if (rule==="level") return r.level;
  if (rule==="pace") return r.pace;
  return rule==="both" ? r.level && r.pace : r.level || r.pace;
}
export function classify(warned:boolean, event:boolean):Grade {
  return warned ? (event ? "hit" : "falseAlarm") : (event ? "miss" : "quiet");
}
export function evaluate(rows:Row[],rule:Rule | "prior",cut:number,down:boolean) {
  const counts = {hit:0,miss:0,falseAlarm:0,quiet:0};
  const tested = rows.filter(r=>rule!=="prior" || r.prior!==null).map(r=>{
    const signal = rule==="prior" ? adverse(r.prior!,cut,down) : warning(r,rule);
    const event = adverse(r.change,cut,down);
    const grade = classify(signal,event);
    counts[grade]++;
    return {...r,signal,event,grade};
  });
  return {tested,...counts, events:counts.hit+counts.miss, warnings:counts.hit+counts.falseAlarm, n:tested.length};
}
export const rate = (a:number,b:number) => b ? (100*a/b).toFixed(1)+"%" : "—";

// Evaluate first crossings separately. Require a known, consecutive prior period
// and count only starts whose signal is in the selected window.
export function firstCrossings(pair: Pair,selected:Row[],cut:number) {
  const byDate=new Map(pair.rows.map(r=>[r.target,r]));
  return selected.filter(r=>{
    const t = new Date(r.target+"-01T00:00:00Z");
    t.setUTCMonth(t.getUTCMonth()-pair.span);
    const previous=byDate.get(t.toISOString().slice(0,7));
    return previous && !adverse(previous.change,cut,pair.down) && adverse(r.change,cut,pair.down);
  });
}

export function onsets(pair: Pair,selected:Row[],rule:Rule,cut:number) {
  const starts=firstCrossings(pair,selected,cut);
  return {n:starts.length, hits:starts.filter(r=>warning(r,rule)).length};
}

// A hypothetical cost-loss comparison with one reversible action per period.
// Units are indexed to 100 of avoidable loss. No probabilities or dollar values
// are learned from these counts.
export function actionCost(events:number,hit:number,warnings:number,n:number,cost:number) {
  const always=n*cost, never=100*events, signal=warnings*cost+100*(events-hit);
  return {always,never,signal,difference:Math.min(always,never)-signal,
    limit:warnings ? 100*hit/warnings : null};
}
export function csvDownload(filename:string, rows:(string|number|boolean|null)[][]) {
  const text=rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const link=document.createElement("a");
  link.download=filename+".csv";
  link.href=URL.createObjectURL(new Blob(["\uFEFF",text],{type:"text/csv;charset=utf-8"}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
