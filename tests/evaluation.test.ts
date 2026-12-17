import { expect, it } from "vitest";
import { actionCost, evaluate, onsets, rate, type Pair, type Row } from "../src/lib/evaluation";

const example = (target:string,change:number,level:boolean,pace:boolean,prior:number|null=null) =>
  ({target,change,prior,level,pace} as Row);
const rows=[example("2021-12",0,true,false),example("2022-01",5,true,true,0),
  example("2022-02",6,false,true,7),example("2022-03",1,true,true,6),example("2022-05",7,false,false)];
it("counts all four cells and handles exact cutoffs and unavailable comparators",()=>{
  expect(evaluate(rows,"both",5,false)).toMatchObject({hit:1,miss:2,falseAlarm:1,quiet:1,n:5,warnings:2,events:3});
  expect(evaluate(rows,"either",5,false).hit).toBe(2);
  expect(evaluate(rows,"prior",5,false)).toMatchObject({hit:1,falseAlarm:1,n:3});
  expect(evaluate([example("2022-01",-20,false,true)],"pace",20,true).hit).toBe(1);
  expect(rate(0,0)).toBe("—");
  expect(rate(0,2)).toBe("0.0%");
});
it("separates new episodes from repeated months, missing months and left-censored periods",()=>{
  expect(onsets({rows,span:1} as Pair,rows.slice(1),"both",5)).toEqual({hits:1,n:1});
  const quarterly=[example("2020-10",0,false,false),example("2021-01",12,true,false)];
  expect(onsets({rows:quarterly,span:3} as Pair,quarterly,"pace",10)).toEqual({hits:0,n:1});
});

it("charges for all warnings and only missed preventable losses",()=>{
  expect(actionCost(24,6,18,92,25)).toMatchObject({always:2300,never:2400,signal:2250,difference:50});
  expect(actionCost(12,0,0,29,20)).toMatchObject({signal:1200,limit:null});
  expect(actionCost(2,2,4,8,50)).toMatchObject({signal:200,limit:50,difference:0});
});
