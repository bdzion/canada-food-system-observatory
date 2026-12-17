import { MODELLED, SCEN, STORIES, fmtDay } from "../legacy/core.js";
import { defaultState } from "../legacy/integrated.js";

export type Inputs = Record<string, number>;
export type Param = {id: string; label: string; min: number; max: number; step: number; fmt: (v: number) => string};
export type Exercise = {
  title: string; set: string[]; kappa: number; penalty: number; plan: boolean;
  state: Record<string, Inputs>; story?: string; fromTest: boolean;
};
export type Option = "watch" | "ready" | "late" | "custom" | "none";
export type Call = {choice: Option; day: number};
export type Calls = Record<string, Call>;
export const names = {watch: "Watch", ready: "Get ready", late: "Act now", custom: "Your date", none: "No response"};
export const params = (k: string): Param[] => SCEN[k].params;
export const dayParam = (k: string) => params(k).find(p => p.id === "a")!;
export const dateLabel = (k: string, d: number) => Number.isFinite(d) ? fmtDay(SCEN[k], d) : "No response";

export function yearLink(set: string[], kappa: number, penalty: number, plan: boolean) {
  const q = new URLSearchParams({set: set.join(","), kappa: String(kappa), penalty: String(penalty), plan: plan ? "1" : "0"});
  return "#/timelines/game?" + q.toString();
}

export function testLink(k: string, settings: Inputs) {
  const q = new URLSearchParams({case: k, test: "1"});
  for (const p of params(k)) q.set(p.id, String(settings[p.id]));
  return "#/timelines/game?" + q.toString();
}

export function readExercise(q: URLSearchParams): Exercise | null {
  const preset = STORIES.find(s => s.id === q.get("story"));
  const single = q.get("case");
  const set: string[] = preset ? [...preset.on] : single ? [single] : [...new Set((q.get("set") || "").split(","))];
  if (!set.length || set.some(k => !MODELLED.includes(k))) return null;
  if (preset?.id === "everything") set.splice(0,set.length,"phosphate","export","avian-flu","drought","workforce","rail","cyber");
  const state = defaultState();
  const read = (key: string, min: number, max: number, step: number, fallback: number) => {
    const s = q.get(key), n = Number(s);
    return s?.trim() && Number.isFinite(n) && n >= min && n <= max &&
      Math.abs((n-min)/step - Math.round((n-min)/step)) < 1e-7 ? n : fallback;
  };
  const fromTest = !!single && !preset && q.get("test") === "1";
  if (fromTest) for (const p of params(set[0])) {
    const v = state[set[0]];
    v[p.id] = read(p.id,p.min,p.max,p.step,v[p.id]);
  }
  return {title: preset?.title || (set.length > 1 ? "Your combination of threats" : SCEN[set[0]].tab),
    set, state, story: preset?.id, fromTest, kappa: read("kappa",0,40,1,8),
    penalty: read("penalty",0,21,1,5), plan: q.get("plan") === "1"};
}

export function signs(k: string, inputs: Inputs): [string,number,string][] {
  return SCEN[k].signals(SCEN[k].run(inputs, Infinity));
}
export const delay = (x: Exercise) => x.plan ? 0 : x.penalty * (x.set.length - 1);
export function calculate(x: Exercise, calls: Calls | "ready" | "late" | "none") {
  // Same timing and overlapping-loss assumptions as the annual calculator.
  // Each threat has its own clock. Never use a cost or outcome to choose the start.
  const per = x.set.map(k => {
    const s = SCEN[k], p = x.state[k], sig = signs(k,p);
    const call = typeof calls === "string" ? {choice: calls, day: 0} : calls[k];
    const choice = call.choice;
    const start = choice === "none" ? Infinity : choice === "custom" ? call.day :
      Math.max(0,sig[{watch:0,ready:1,late:2}[choice]][1]);
    const actual = start + delay(x);
    const run = s.run(p,actual);
    const lateStart = Number.isFinite(actual) && actual > run.y.length-1;
    const loss = run.loss * (1 + x.kappa/100 * (x.set.length-1));
    return {k,choice,start,actual,lateStart,loss,cost:run.cost as number,total:loss+run.cost,
      outcome:s.endLabel(run) as string};
  });
  const loss = per.reduce((a,p) => a+p.loss,0), cost = per.reduce((a,p) => a+p.cost,0);
  return {per, loss, cost, total:loss+cost};
}

const money = new Intl.NumberFormat("en-CA",{maximumFractionDigits:1});
export const cad = (m: number) => Math.abs(m)>0 && Math.abs(m)<0.05 ? "under $0.05M" : "$"+money.format(m)+"M";
export function difference(delta: number) {
  return Math.abs(delta) < 1e-6 ? "the same" : cad(Math.abs(delta)) + (delta > 0 ? " less" : " more");
}
