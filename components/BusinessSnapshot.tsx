"use client";
import {useMemo} from "react";
import {workspacePerformance} from "@/lib/workspace-performance";
import type {Module,Row} from "@/lib/workspace";
import s from "./DecisionCenter.module.css";
export default function BusinessSnapshot({module:m,rows}:{module:Module;rows:Row[]}){
 const measures=useMemo(()=>workspacePerformance(m,rows),[m,rows]);
 if(!rows.length)return null;
 return <div className={s.snapshot}><div className={s.snapshotHead}><h3>Business snapshot</h3><span>Calculated from valid saved records</span></div><div className={s.snapshotGrid}>{measures.map(x=><div key={x.label}><small>{x.label}</small><strong>{x.value}</strong><span>{x.detail}</span></div>)}</div></div>
}
