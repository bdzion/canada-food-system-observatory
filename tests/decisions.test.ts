import { timingSeries } from "../src/components/Timing";
import { describe, expect, it } from "vitest";
import { MODELLED, STORIES } from "../src/legacy/core.js";
import { integrated } from "../src/legacy/integrated.js";
import { breakEven, cad, calculate, delay, readExercise, testLink, yearLink, type Exercise } from "../src/lib/decisions";

const read = (url:string) => readExercise(new URLSearchParams(url.split("?").pop()));
describe("Make the call", () => {
  const games = [...STORIES.map(s => "story="+s.id), ...MODELLED.map(k => "case="+k)];
  for (const query of games) it(query+" keeps the same cost basis as the annual calculator", () => {
    const x = read(query) as Exercise;
    for(const plan of [true,false]) for (const call of ["none","ready","late"] as const) {
      const output = calculate({...x,plan},call);
      const benchmark = integrated(x,call==="none"?null:call==="ready"?0:"react",plan,x.state);
      expect(output.total).toBeCloseTo(benchmark.combined,6);
      expect(output.loss).toBeCloseTo(benchmark.loss,6);
      expect(output.cost).toBeCloseTo(benchmark.cost,6);
      expect(output.per.every(r=>r.outcome && !r.outcome.includes("NaN"))).toBe(true);
    }
  });
  it("changes only the intended decision, with an explicit shared delay", () => {
    const x = read(yearLink(["rail","drought"],12,4,false))!;
    const mixed = calculate(x,{rail:{choice:"watch",day:0},drought:{choice:"none",day:0}});
    expect(mixed.per[0].actual).toBe(4);
    expect(mixed.per[1]).toEqual(calculate(x,"none").per[1]);
    expect(mixed.total).not.toEqual(calculate(x,"late").total);
    expect(delay({...x,plan:true})).toBe(0);
  });
  it("preserves the slider inputs and accepts only known cases and values", () => {
    for(const k of MODELLED){
      const x=read("case="+k)!;
      expect(read(testLink(k,x.state[k]))!.state[k]).toEqual(x.state[k]);
    }
    const x=read(testLink("rail",{a:6,dur:33,eff:60}))!;
    expect(x.state.rail).toEqual({a:6,dur:33,eff:60});
    expect(calculate(x,{rail:{choice:"custom",day:6}}).per[0].actual).toBe(6);
    expect(read("case=__proto__")).toBeNull();
    expect(read("set=")).toBeNull();
    expect(read("case=rail&test=1&eff=56&dur=-1&penalty=222")!.state.rail).toEqual(read("case=rail")!.state.rail);
    expect(read("set=rail,drought,rail")!.set).toEqual(["rail","drought"]);
  });
});

it("reproduces the original phosphate example and the last half-benefit date",()=>{
  const x=read("case=phosphate&test=1&short=50&eff=70&a=20")!;
  const {curve,late,half,none}=timingSeries(x,"phosphate");
  expect(Math.round(curve[20].total)).toBe(162);
  expect(Math.round(late.total)).toBe(284);
  expect(Math.round(none)).toBe(805);
  expect(half?.day).toBe(100);
});
it("matches the timing chart to each threat's contribution after a shared delay",()=>{
  const x=read("story=everything")!;
  const calls=Object.fromEntries(x.set.map(k=>[k,{choice:"custom" as const,day:x.state[k].a}]));
  for (const r of calculate(x,calls).per) {
    const {curve,none}=timingSeries(x,r.k);
    expect(curve[r.start].total).toBeCloseTo(r.total,6);
    expect(none).toBeGreaterThanOrEqual(0);
  }
});
it("rounds model costs and computes the break-even chance for acting on a warning",()=>{
  expect(cad(4.24)).toBe("$4.2M");
  expect(cad(338.8)).toBe("$339M");
  expect(cad(1800.6)).toBe("$1.8B");
  expect(cad(0.01)).toBe("under $0.05M");
  // Early action costs 232.5 whether or not the threat arrives and saves 338.8 if it does.
  expect(breakEven(232.5,338.8)).toBeCloseTo(232.5/571.3,6);
  expect(breakEven(0,100)).toBeNull();
  expect(breakEven(50,-1)).toBeNull();
});
