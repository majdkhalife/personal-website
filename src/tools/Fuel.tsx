import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2, Search, Lock, Download, Upload } from "lucide-react";
import { initialData, localDate, meals, nutrients, parseBackup, shiftDate, STORAGE_KEY, total, uid, type Food, type FuelData, type Macros, type Meal } from "./fuelData";

const labels = ["Energy", "Protein", "Carbohydrates", "Fat"];
const units = ["kcal", "g", "g", "g"];
const button = "inline-flex min-h-11 items-center justify-center gap-2 border border-line-strong bg-surface px-3 text-sm font-medium hover:bg-paper disabled:opacity-40";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-ink";
const field = "min-h-11 w-full min-w-0 border border-line-strong bg-surface px-3 text-base";
const round = (n: number) => Math.round(n).toLocaleString();
function load(): { data: FuelData; warning: string } {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return {data: parseBackup(raw), warning: ""}; }
  catch { return { data: initialData(), warning: "Could not read existing diary. Import a backup before replacing it." }; }
  return {data: initialData(), warning: ""};
}
function GramField({ children }: { children: ReactNode }) {
  return <div className="relative w-24 shrink-0">
    {children}
    <span aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-sm font-medium text-muted">g</span>
  </div>;
}
const gramInput = field + " !pr-7 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
function Amount({ initial, onCommit, label }: { initial: number; onCommit: (n: number) => void; label: string }) {
  return <GramField><input aria-label={label} className={gramInput} inputMode="decimal" type="number" min="0.1" step="any" defaultValue={initial} key={initial} onBlur={e => {const n = Number(e.target.value); if (Number.isFinite(n) && n > 0) onCommit(n); else e.target.value = String(initial);}} onKeyDown={e => { if(e.key === "Enter") e.currentTarget.blur(); }}/></GramField>;
}
export function Fuel() {
  const [initial] = useState(load);
  const [db,setDb] = useState(initial.data);
  const [warning,setWarning] = useState(initial.warning);
  const [date,setDate] = useState(localDate);
  const [meal,setMeal] = useState<Meal>("Breakfast");
  const [search,setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const [tab,setTab] = useState<"All foods"|"Frequent"|"Saved meals">("All foods");
  const [grams,setGrams] = useState<Record<string,string>>({});
  const [notice,setNotice] = useState("");
  const [custom,setCustom] = useState(false);
  const [mealName,setMealName] = useState("");
  const [savingMeal,setSavingMeal] = useState<Meal|null>(null);
  const [targets,setTargets] = useState<Macros>(db.targets);
  useEffect(() => { const previous = document.title; document.title = "Fuel · Majd Khalife"; return () => {document.title = previous;}; }, []);
  function update(next: FuelData) {
    setDb(next);
    try { localStorage.setItem(STORAGE_KEY,JSON.stringify(next)); setWarning(""); }
    catch { setWarning("Storage unavailable. Export a backup before closing this page."); }
  }
  const entries = db.days[date] || [];
  const summary = total(entries);
  const foods = useMemo(() => db.foods.filter(f => f.name.toLowerCase().includes(search.toLowerCase()) && (tab!=="Frequent" || (db.counts[f.id]||0)>0)).sort((a,b)=>tab==="Frequent"?(db.counts[b.id]||0)-(db.counts[a.id]||0):0),[db,search,tab]);
  function add(items: {food: Food; g: number}[]) {
    if (!items.length || items.some(x=>!Number.isFinite(x.g)||x.g<=0)) return;
    const next = items.map(({food,g})=>({...food,g,entry:uid(),meal}));
    const counts = {...db.counts};
    next.forEach(x=>{counts[x.id]=(counts[x.id]||0)+1;});
    update({...db,counts,days:{...db.days,[date]:[...entries,...next]}});
    setNotice(next.length===1?next[0].name+" logged to "+meal:"Meal logged to "+meal);
  }
  function selectMeal(next: Meal) {
    setMeal(next);
    setTab("All foods");
    searchRef.current?.focus({ preventScroll: true });
    searchRef.current?.scrollIntoView({ block: "center", behavior: "auto" });
  }
  function edit(id: string,g: number) { update({...db,days:{...db.days,[date]:entries.map(x=>x.entry===id?{...x,g}:x)}}); }
  function remove(id: string) { update({...db,days:{...db.days,[date]:entries.filter(x=>x.entry!==id)}});setNotice("Entry removed"); }
  function saveFood(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const name = String(f.get("name")).trim();
    const values = Object.fromEntries(nutrients.map(k=>[k,Number(f.get(k))])) as Macros;
    if (!name || nutrients.some(k=>!Number.isFinite(values[k])||values[k]<0)) return;
    update({...db,foods:[{id:uid(),name,...values},...db.foods]});setSearch("");setTab("All foods");setCustom(false);setNotice(name+" added to your foods.");
  }
  function exportData() {const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="fuel-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const week = Array.from({length:7},(_,i)=>db.days[shiftDate(date,-i)]||[]).filter(a=>a.length);
  const average = total(week.flat());
  return <section className="py-8 md:py-14">
    <div className="flex flex-wrap items-end justify-between gap-5 border-b border-ink pb-6">
      <div><h1 className="font-display text-6xl font-semibold tracking-tight">Fuel.</h1><p className="mt-2 text-lg text-muted">Food diary &amp; nutrition history</p></div>
      <div className="flex flex-wrap items-center gap-2"><button className={button} aria-label="Previous day" onClick={()=>setDate(shiftDate(date,-1))}><ChevronLeft size={20}/></button><input className={field+" !w-auto"} aria-label="Diary date" type="date" value={date} onChange={e=>e.target.value&&setDate(e.target.value)}/><button className={button} aria-label="Next day" onClick={()=>setDate(shiftDate(date,1))}><ChevronRight size={20}/></button><button className={button} onClick={()=>setDate(localDate())}>Today</button></div>
    </div>
    <div className="grid grid-cols-2 gap-3 py-5 sm:grid-cols-4">{nutrients.map((k,i)=><article key={k} className="border border-line bg-surface p-4 sm:p-6"><p className="text-sm text-muted">{labels[i]}</p><p className="mt-2 font-display text-3xl font-semibold tabular-nums">{round(summary[k])} <span className="text-sm font-normal text-muted">{units[i]}</span></p>{db.targets[k]>0&&<><div className="my-3 h-1.5 bg-line" role="progressbar" aria-label={labels[i]+" logged"} aria-valuenow={Math.min(100,Math.round(summary[k]/db.targets[k]*100))} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-accent" style={{width:Math.min(100,summary[k]/db.targets[k]*100)+"%"}}/></div><p className="text-xs text-muted">Reference: {round(db.targets[k])} {units[i]}</p></>}</article>)}</div>
    <div className="flex items-center gap-2 pb-4 text-sm text-muted"><Lock size={16}/><span>Your diary stays on this browser. No food logs are published or uploaded.</span></div>
    {warning&&<p role="alert" className="mb-4 border border-warn p-3 text-warn">{warning}</p>}
    <p role="status" className="sr-only">{notice}</p>
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1fr]">
      <section className="min-w-0 border border-line bg-surface p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-2xl font-semibold">Quick add</h2><span className="text-sm font-medium text-accent">Adding to {meal}</span></div>
        <div className="flex flex-wrap gap-2"><label className="relative min-w-36 flex-1"><Search size={17} className="absolute left-3 top-3.5 text-muted"/><input ref={searchRef} aria-label="Search foods" className={field+" !pl-10"} placeholder="Search foods…" value={search} onChange={e=>setSearch(e.target.value)}/></label><select aria-label="Meal" value={meal} onChange={e=>setMeal(e.target.value as Meal)} className={field+" !w-auto"}>{meals.map(m=><option key={m}>{m}</option>)}</select></div>
        <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Food filter">{(["All foods","Frequent","Saved meals"] as const).map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)} className={button+(tab===t?" !border-ink !bg-ink !text-paper":"")}>{t}</button>)}</div>
        <div className="max-h-[480px] overflow-y-auto">
          {tab==="Saved meals" ? (db.recipes.filter(r=>r.name.toLowerCase().includes(search.toLowerCase())).map(r=><div key={r.id} className="flex items-center gap-2 border-b border-line py-3"><div className="min-w-0 flex-1"><p className="font-medium break-words">{r.name}</p><p className="text-sm text-muted">{round(total(r.items).k)} kcal · {r.items.length} foods</p></div><button className={primary} onClick={()=>add(r.items.map(x=>({food:x,g:x.g})))}>Log meal</button><button aria-label={"Delete saved meal "+r.name} className={button} onClick={()=>update({...db,recipes:db.recipes.filter(x=>x.id!==r.id)})}><Trash2 size={16}/></button></div>)) : foods.map(f=><div key={f.id} className="flex items-center gap-2 border-b border-line py-3"><div className="min-w-0 flex-1"><p className="font-medium break-words">{f.name}</p><p className="text-xs text-muted">{f.k} kcal · P {f.p} / C {f.c} / F {f.f} per 100g</p></div><GramField><input className={gramInput} inputMode="decimal" aria-label={f.name+" grams"} type="number" min="0.1" step="any" value={grams[f.id]??"100"} onChange={e=>setGrams({...grams,[f.id]:e.target.value})}/></GramField><button aria-label={"Log "+f.name} className={primary} disabled={!(Number(grams[f.id]??100)>0)} onClick={()=>add([{food:f,g:Number(grams[f.id]??100)}])}><Plus size={20}/></button></div>)}
          {tab==="Saved meals"&&!db.recipes.some(r=>r.name.toLowerCase().includes(search.toLowerCase()))&&<p className="py-6 text-muted">No saved meals match. Save one from your diary.</p>}
          {tab!=="Saved meals"&&!foods.length&&<p className="py-6 text-muted">No matching foods.</p>}
        </div>
        <button className={button+" mt-4 w-full"} onClick={()=>setCustom(!custom)} aria-expanded={custom}><Plus size={16}/> Create custom food</button>
        {custom&&<form className="mt-4 grid grid-cols-2 gap-3" onSubmit={saveFood}><label className="col-span-2 text-sm">Food name<input name="name" required maxLength={200} className={field}/></label>{nutrients.map((k,i)=><label className="text-sm" key={k}>{labels[i]} / 100g<input className={field} required name={k} type="number" min="0" step="any"/></label>)}<button className={primary+" col-span-2"}>Save food</button></form>}
      </section>
      <section className="min-w-0 border border-line bg-surface p-4 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">Food diary</h2>
        {meals.map(m=>{const group=entries.filter(x=>x.meal===m);return <section key={m} className="mt-5 border-t border-line pt-3"><h3><button type="button" aria-label={"Add food to "+m} aria-pressed={meal===m} onClick={()=>selectMeal(m)} className={"flex min-h-11 w-full items-center justify-between gap-2 border px-3 py-2 text-left transition-colors "+(meal===m?"border-accent bg-paper text-accent":"border-transparent hover:border-line-strong hover:bg-paper")}><span className="font-display text-lg font-semibold">{m}</span><span className="flex items-center gap-2"><span className="font-mono text-sm text-muted">{round(total(group).k)} kcal</span><span className="inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap"><Plus size={17}/><span className="hidden sm:inline">Add food</span></span></span></button></h3>{group.length?group.map(x=><div key={x.entry} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="font-medium break-words">{x.name}</p><p className="text-xs text-muted">{round(x.k*x.g/100)} kcal · P {round(x.p*x.g/100)} / C {round(x.c*x.g/100)} / F {round(x.f*x.g/100)}</p></div><Amount initial={x.g} label={x.name+" logged grams"} onCommit={g=>edit(x.entry,g)}/><button className={button} aria-label={"Remove "+x.name} onClick={()=>remove(x.entry)}><Trash2 size={16}/></button></div>):<p className="py-3 text-sm text-muted">Nothing logged yet.</p>}{!!group.length&&<button className={button+" mt-2"} onClick={()=>{setSavingMeal(m);setMealName(m);}}>Save as meal</button>}{savingMeal===m&&<form className="mt-2 flex gap-2" onSubmit={e=>{e.preventDefault();if(!mealName.trim())return;update({...db,recipes:[...db.recipes,{id:uid(),name:mealName.trim(),items:group}]});setSavingMeal(null);}}><input className={field} aria-label="Saved meal name" required maxLength={200} value={mealName} onChange={e=>setMealName(e.target.value)}/><button className={primary}>Save</button><button type="button" className={button} onClick={()=>setSavingMeal(null)}>Cancel</button></form>}</section>;})}
      </section>
    </div>
    <div className="my-5 grid gap-5 md:grid-cols-2">
      <section className="border border-line bg-surface p-4 sm:p-6"><h2 className="font-display text-xl font-semibold">7-day averages</h2><p className="mt-1 text-sm text-muted">{week.length} of 7 days logged · logged days only</p><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{nutrients.map((k,i)=><div key={k}><div className="text-xs text-muted">{labels[i]}</div><div className="font-display text-xl font-semibold">{week.length?round(average[k]/week.length):"—"} <span className="text-xs font-normal">{units[i]}</span></div></div>)}</div></section>
      <section className="border border-line bg-surface p-4 sm:p-6"><h2 className="font-display text-xl font-semibold">Personal settings</h2><details className="mt-3"><summary className="cursor-pointer text-sm font-medium">Optional daily reference values</summary><form onSubmit={e=>{e.preventDefault();update({...db,targets});}} className="mt-3 grid grid-cols-2 gap-3">{nutrients.map((k,i)=><label key={k} className="text-sm">{labels[i]} ({units[i]})<input type="number" min="0" step="any" className={field} value={targets[k]||""} placeholder="None" onChange={e=>setTargets({...targets,[k]:Number(e.target.value)})}/></label>)}<button className={primary}>Save references</button></form></details><div className="mt-4 flex flex-wrap gap-2"><button className={button} onClick={exportData}><Download size={16}/> Export backup</button><label className={button+" cursor-pointer"}><Upload size={16}/> Import backup<input type="file" accept=".json,application/json" className="sr-only" onChange={async e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;try{const next=parseBackup(await file.text());if(window.confirm("Replace this browser’s Fuel diary with the backup?")){update(next);setTargets(next.targets);setNotice("Backup restored");}}catch{setWarning("Invalid backup. Your diary has not changed.");}}}/></label></div></section>
    </div>
    <p className="pb-6 text-sm text-muted">Food values are estimates; use your product labels for accuracy and distinguish raw from cooked weights. Export backups regularly. Clearing site data removes the local diary.</p>
  </section>;
}
