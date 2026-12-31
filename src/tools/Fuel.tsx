import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2, Search, Lock, Download, Upload, Camera, Copy, Pencil } from "lucide-react";
import { initialData, localDate, meals, nutrients, parseBackup, shiftDate, STORAGE_KEY, total, uid, microInfo, microKeys, microTotal, defaultPortion, toGrams, parseQuick, copyPrevious, trainingTypes, type Food, type FuelData, type Macros, type Meal, type Portion, type Entry, type Micro, type Training, type Nutrient, type MicroKey, type ParsedItem } from "./fuelData";
import { parseNutritionLabel, scanNutritionLabel, type LabelValues } from "./fuelLabel";

const labels = ["Energy", "Protein", "Carbohydrates", "Fat"];
const units = ["kcal", "g", "g", "g"];
const button = "inline-flex min-h-11 items-center justify-center gap-2 border border-line-strong bg-surface px-3 text-sm font-medium hover:bg-paper disabled:opacity-40";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-ink disabled:opacity-40";
const field = "min-h-11 w-full min-w-0 border border-line-strong bg-surface px-3 text-base";
const panel = "min-w-0 border border-line bg-surface p-4 sm:p-6";
const round = (n: number) => Math.round(n).toLocaleString();
const precise = (n:number)=>Number(n.toFixed(2)).toLocaleString();
function load(): { data: FuelData; warning: string } {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return {data: parseBackup(raw), warning: ""}; }
  catch { return { data: initialData(), warning: "Could not read existing diary. Import a backup before replacing it." }; }
  return {data: initialData(), warning: ""};
}
function GramField({ children, unit="g" }: { children: ReactNode; unit?:string }) {
  return <div className="relative w-24 shrink-0">{children}<span aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-sm font-medium text-muted">{unit}</span></div>;
}
const gramInput = field + " !pr-7 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
function Amount({ initial, onCommit, label }: { initial: number; onCommit: (n: number) => void; label: string }) {
  return <GramField><input aria-label={label} className={gramInput} inputMode="decimal" type="number" min="0.1" step="any" defaultValue={initial} key={initial} onBlur={e=>{const n=Number(e.target.value);if(Number.isFinite(n)&&n>0&&n!==initial)onCommit(n);else e.target.value=String(initial);}} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur();}}/></GramField>;
}
function FoodForm({food,onSave,onCancel}:{food?:Food;onSave:(f:Food)=>void;onCancel:()=>void}) {
  const [name,setName]=useState(food?.name??"");
  const [basis,setBasis]=useState<"100g"|"serving">("100g");
  const [servingName,setServingName]=useState(food?.serving?.label??"serving");
  const [servingGrams,setServingGrams]=useState(food?.serving?String(food.serving.grams):"");
  const [values,setValues]=useState<LabelValues>(()=>food?Object.fromEntries([...nutrients.map(k=>[k,String(food[k])]),...Object.entries(food.micro??{}).map(([k,v])=>[k,String(v)])]):{});
  const formRef=useRef<HTMLFormElement>(null);
  useEffect(()=>{formRef.current?.scrollIntoView({block:"nearest",behavior:"auto"});},[]);
  const [busy,setBusy]=useState(false);const [status,setStatus]=useState("");const [ocr,setOcr]=useState("");const [review,setReview]=useState(false);
  const editValue=(key:Nutrient|MicroKey,v:string)=>setValues(old=>({...old,[key]:v}));
  const applyText=(text:string)=>{const result=parseNutritionLabel(text);setValues(result.values);setBasis(result.basis);if(result.servingGrams)setServingGrams(result.servingGrams);setReview(false);setStatus("Review the detected amounts and choose the correct column and basis before saving.");};
  async function scan(file:File){setBusy(true);setStatus("Preparing on-device scanner…");setReview(false);try{const result=await scanNutritionLabel(file,setStatus);setOcr(result);applyText(result);}catch(e){setStatus("Could not read this image. Try a clear JPG/PNG or enter the label manually. "+(e instanceof Error?e.message:""));}finally{setBusy(false);}}
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const g=Number(servingGrams);if(!name.trim()||(servingGrams.trim()&&!(Number.isFinite(g)&&g>0))||(basis==="serving"&&!(g>0))||(basis==="serving"&&!servingName.trim()))return;
    if(nutrients.some(k=>values[k]===undefined||values[k]===""||!Number.isFinite(Number(values[k]))||Number(values[k])<0))return;
    const factor=basis==="serving"?100/g:1;const m:Micro={};
    for(const k of microKeys){const v=values[k];if(v!==undefined&&v.trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0)m[k]=Number(v)*factor;}
    const macros=Object.fromEntries(nutrients.map(k=>[k,Number(values[k])*factor])) as Macros;
    onSave({id:food?.id??uid(),name:name.trim(),...macros,micro:m,...(g>0?{serving:{label:servingName.trim()||"serving",grams:g}}:{})});
  }
  return <form ref={formRef} className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4" onSubmit={save}>
    <div className="col-span-2 flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-lg font-semibold">{food?"Edit food":"New food"}</h3><label className={button+" cursor-pointer"}><Camera size={17}/> {busy?"Reading…":"Scan label"}<input type="file" accept="image/*" capture="environment" disabled={busy} className="sr-only" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void scan(f);}}/></label></div>
    {status&&<p className="col-span-2 text-sm text-muted" role="status">{status}</p>}
    <details className="col-span-2"><summary className="cursor-pointer text-sm">Paste / review label text</summary><textarea aria-label="Nutrition label text" value={ocr} onChange={e=>setOcr(e.target.value)} rows={5} className={field+" mt-2 py-2"} placeholder="Calories 160\nProtein 24 g\n..."/><button className={button+" mt-2"} type="button" disabled={!ocr.trim()||busy} onClick={()=>applyText(ocr)}>Read label text</button></details>
    <label className="col-span-2 text-sm">Food name<input required maxLength={200} value={name} className={field} onChange={e=>setName(e.target.value)}/></label>
    <label className="col-span-2 text-sm">Nutrition amounts shown on label<select className={field} value={basis} onChange={e=>setBasis(e.target.value as typeof basis)}><option value="100g">Per 100 g</option><option value="serving">Per serving</option></select></label>
    <label className="text-sm">Serving unit (optional)<input className={field} value={servingName} onChange={e=>setServingName(e.target.value)} placeholder="slice, container, egg"/></label>
    <label className="text-sm">Grams per serving <input type="number" min="0.1" step="any" required={basis==="serving"} className={field} value={servingGrams} onChange={e=>setServingGrams(e.target.value)} placeholder="e.g. 50"/></label>
    {nutrients.map((k,i)=><label className="text-sm" key={k}>{labels[i]} ({units[i]})<input className={field} required value={values[k]??""} onChange={e=>editValue(k,e.target.value)} type="number" min="0" step="any"/></label>)}
    <details className="col-span-2"><summary className="cursor-pointer text-sm font-medium">Fiber & micronutrients (optional)</summary><div className="mt-3 grid grid-cols-2 gap-3">{microKeys.map(k=><label className="text-sm" key={k}>{microInfo[k].label} ({microInfo[k].unit})<input className={field} value={values[k]??""} placeholder="Unknown" onChange={e=>editValue(k,e.target.value)} type="number" min="0" step="any"/></label>)}</div></details>
    {ocr&&<label className="col-span-2 flex items-start gap-2 text-sm"><input type="checkbox" checked={review} onChange={e=>setReview(e.target.checked)} required/> I verified the values, units, serving weight and label column.</label>}
    <button className={primary} disabled={busy||(!!ocr&&!review)}>Save food</button><button type="button" className={button} onClick={onCancel}>Cancel</button>
    <p className="col-span-2 text-xs text-muted">Photo processing runs locally. Scan English labels or paste text; check all values against packaging. Serving weights must be in grams.</p>
  </form>;
}
type Draft={amount:string;unit:Portion["unit"]};
function FoodRow({f,portion,onChange,onAdd,onEdit}:{f:Food;portion:Draft;onChange:(x:Draft)=>void;onAdd:()=>void;onEdit:()=>void}){
  const grams=toGrams(f,{amount:Number(portion.amount),unit:portion.unit});
  return <div className="flex flex-wrap items-center gap-2 border-b border-line py-3">
    <div className="min-w-0 flex-[1_1_120px]"><p className="font-medium break-words">{f.name}</p><p className="text-xs text-muted">{f.k} kcal · P {f.p} / C {f.c} / F {f.f} per 100g</p>{portion.unit==="serving"&&grams>0&&<p className="text-xs text-muted">{precise(grams)} g · {round(f.k*grams/100)} kcal</p>}</div>
    <div className="flex items-center gap-1.5">
      <GramField unit={portion.unit==="g"?"g":"×"}><input className={gramInput} inputMode="decimal" aria-label={f.name+" quantity"} type="number" min="0.01" step="any" value={portion.amount} onChange={e=>onChange({...portion,amount:e.target.value})}/></GramField>
      {f.serving&&<select className={field+" !w-auto max-w-[115px] !px-2 !text-sm"} aria-label={f.name+" unit"} value={portion.unit} onChange={e=>{const unit=e.target.value as Portion["unit"];const a=unit==="g"?grams:grams/f.serving!.grams;onChange({unit,amount:String(Number(a.toFixed(3))||1)});}}><option value="g">g</option><option value="serving">{f.serving.label}</option></select>}
      <button aria-label={"Log "+f.name} className={primary+" !px-3"} disabled={!(Number.isFinite(grams)&&grams>0)} onClick={onAdd}><Plus size={20}/></button>
      <button aria-label={"Edit "+f.name} className={button+" !px-2"} onClick={onEdit}><Pencil size={15}/></button>
    </div>
  </div>;
}
function Trends({db,date}:{db:FuelData;date:string}) {
  const [period,setPeriod]=useState(7);const [metric,setMetric]=useState<Nutrient>("k");
  const series=Array.from({length:period},(_,i)=>{const d=shiftDate(date,i-period+1),es=db.days[d]??[];return {date:d,logged:es.length>0,value:total(es)[metric],training:db.training?.[d]};});
  const logged=series.filter(x=>x.logged);const averages=total(logged.flatMap(x=>db.days[x.date]??[]));const max=Math.max(...series.map(x=>x.value),1);const label=labels[nutrients.indexOf(metric)],unit=units[nutrients.indexOf(metric)];
  return <section className={panel+" my-5"}><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-display text-2xl font-semibold">Nutrition & training trends</h2><p className="mt-1 text-sm text-muted">{logged.length} of {period} days logged · blank bars are unlogged days</p></div><div className="flex gap-2"><select aria-label="Trend metric" className={field+" !w-auto"} value={metric} onChange={e=>setMetric(e.target.value as Nutrient)}>{nutrients.map((k,i)=><option value={k} key={k}>{labels[i]}</option>)}</select><select aria-label="Trend period" className={field+" !w-auto"} value={period} onChange={e=>setPeriod(Number(e.target.value))}>{[7,14,30].map(n=><option key={n} value={n}>{n} days</option>)}</select></div></div>
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{nutrients.map((k,i)=><div key={k} className="border border-line p-3"><p className="text-sm text-muted">{labels[i]} average</p><p className="font-display text-xl font-semibold">{logged.length?round(averages[k]/logged.length):"—"} <span className="text-xs font-normal">{units[i]}</span></p></div>)}</div><div className="my-5 flex items-baseline gap-2"><span className="font-display text-3xl font-semibold">{logged.length?round(logged.reduce((s,x)=>s+x.value,0)/logged.length):"—"}</span><span className="text-sm text-muted">{unit} average {label.toLowerCase()} · logged days</span></div>
    <div className="overflow-x-auto"><div className="grid items-end gap-1.5" style={{gridTemplateColumns:"repeat("+period+", minmax("+ (period===7?42:32)+"px, 1fr))",minWidth:period*40}}>
      {series.map((x,i)=><div key={x.date} className="text-center" title={x.date+" · "+(x.logged?round(x.value)+" "+unit:"Not logged")+" · "+(x.training??"No training tag")}><div className="relative flex h-36 items-end justify-center border-b border-line"><div className={x.logged?"w-full max-w-12 bg-accent":"w-full max-w-12 border border-dashed border-line-strong"} style={{height:x.logged?Math.max(2,x.value/max*100)+"%":"7px"}}/><span className="sr-only">{x.date}: {x.logged?round(x.value)+" "+unit:"not logged"}</span></div><p className="mt-1 text-[11px] text-muted">{period===7||i%2===0?x.date.slice(5):" "}</p><p className="min-h-8 text-[10px] leading-tight text-muted">{x.training??"—"}</p></div>)}
    </div></div><p className="mt-3 text-xs text-muted">Training tags are manually entered for each diary date. No automatic workout import.</p>
  </section>;
}
export function Fuel() {
  const [initial]=useState(load);const [db,setDb]=useState(initial.data);const [warning,setWarning]=useState(initial.warning);
  const [date,setDate]=useState(localDate);const [meal,setMeal]=useState<Meal>("Breakfast");const [search,setSearch]=useState("");const searchRef=useRef<HTMLInputElement>(null);
  const [tab,setTab]=useState<"All foods"|"Frequent"|"Saved meals">("All foods");const [portions,setPortions]=useState<Record<string,Draft>>({});
  const [notice,setNotice]=useState("");const [custom,setCustom]=useState<false|"new"|Food>(false);
  const [mealName,setMealName]=useState("");const [savingMeal,setSavingMeal]=useState<Meal|null>(null);const [targets,setTargets]=useState<Macros>(db.targets);
  const [quick,setQuick]=useState("");const [parsed,setParsed]=useState<ParsedItem[]>([]);
  useEffect(()=>{const previous=document.title;document.title="Fuel · Majd Khalife";return()=>{document.title=previous;};},[]);
  function update(next:FuelData){setDb(next);try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next));setWarning("");}catch{setWarning("Storage unavailable. Export a backup before closing this page.");}}
  const entries=db.days[date]??[];const summary=total(entries);
  const foods=useMemo(()=>db.foods.filter(f=>f.name.toLowerCase().includes(search.toLowerCase())&&(tab!=="Frequent"||(db.counts[f.id]||0)>0)).sort((a,b)=>tab==="Frequent"?(db.counts[b.id]||0)-(db.counts[a.id]||0):0),[db,search,tab]);
  function add(items:{food:Food;g:number;portion?:Portion}[],destination=meal) {
    if(!items.length||items.some(x=>!Number.isFinite(x.g)||x.g<=0))return;
    const next:Entry[]=items.map(({food,g,portion})=>({...food,g,portion:portion??{amount:g,unit:"g"},entry:uid(),meal:destination}));
    const counts={...db.counts},last={...db.last};next.forEach(x=>{counts[x.id]=(counts[x.id]||0)+1;last[x.id]=x.portion!;});
    update({...db,counts,last,days:{...db.days,[date]:[...entries,...next]}});setNotice(next.length===1?next[0].name+" logged to "+destination:next.length+" foods logged to "+destination);
    setPortions(old=>{const copy={...old};next.forEach(e=>delete copy[e.id]);return copy;});
  }
  function selectMeal(next:Meal){setMeal(next);setTab("All foods");searchRef.current?.focus({preventScroll:true});searchRef.current?.scrollIntoView({block:"center",behavior:"auto"});}
  function edit(id:string,g:number){const item=entries.find(x=>x.entry===id);if(!item)return;update({...db,last:{...db.last,[item.id]:{amount:g,unit:"g"}},days:{...db.days,[date]:entries.map(x=>x.entry===id?{...x,g,portion:{amount:g,unit:"g"}}:x)}});}
  function remove(id:string){update({...db,days:{...db.days,[date]:entries.filter(x=>x.entry!==id)}});setNotice("Entry removed");}
  function saveFood(food:Food){const exists=db.foods.some(x=>x.id===food.id);update({...db,foods:exists?db.foods.map(x=>x.id===food.id?food:x):[food,...db.foods]});setSearch(food.name);setTab("All foods");setCustom(false);setPortions(old=>{const c={...old};delete c[food.id];return c;});setParsed([]);setNotice(food.name+" saved.");}
  function exportData(){const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="fuel-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  const ready=parsed.length>0&&parsed.every(x=>x.food&&x.portion&&toGrams(x.food,x.portion)>0&&Number.isFinite(toGrams(x.food,x.portion)));
  const dayTraining=db.training?.[date]??"";
  function changeDate(next:string){setDate(next);setSavingMeal(null);}
  return <section className="py-8 md:py-14">
    <div className="flex flex-wrap items-end justify-between gap-5 border-b border-ink pb-6"><div><h1 className="font-display text-6xl font-semibold tracking-tight">Fuel.</h1><p className="mt-2 text-lg text-muted">Food diary &amp; nutrition history</p></div><div className="flex flex-wrap items-center gap-2"><button className={button} aria-label="Previous day" onClick={()=>changeDate(shiftDate(date,-1))}><ChevronLeft size={20}/></button><input className={field+" !w-auto"} aria-label="Diary date" type="date" value={date} onChange={e=>e.target.value&&changeDate(e.target.value)}/><button className={button} aria-label="Next day" onClick={()=>changeDate(shiftDate(date,1))}><ChevronRight size={20}/></button><button className={button} onClick={()=>changeDate(localDate())}>Today</button></div></div>
    <div className="grid grid-cols-2 gap-3 py-5 sm:grid-cols-4">{nutrients.map((k,i)=><article key={k} className="border border-line bg-surface p-4 sm:p-6"><p className="text-sm text-muted">{labels[i]}</p><p className="mt-2 font-display text-3xl font-semibold tabular-nums">{round(summary[k])} <span className="text-sm font-normal text-muted">{units[i]}</span></p>{db.targets[k]>0&&<><div className="my-3 h-1.5 bg-line" role="progressbar" aria-label={labels[i]+" logged"} aria-valuenow={Math.min(100,Math.round(summary[k]/db.targets[k]*100))} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-accent" style={{width:Math.min(100,summary[k]/db.targets[k]*100)+"%"}}/></div><p className="text-xs text-muted">Reference: {round(db.targets[k])} {units[i]}</p></>}</article>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3 pb-4"><div className="flex items-center gap-2 text-sm text-muted"><Lock size={16}/> Diary and label photos stay in this browser.</div><label className="flex flex-wrap items-center gap-2 text-sm font-medium">Training for this day<select className={field+" !w-auto"} aria-label="Training type" value={dayTraining} onChange={e=>{const training={...db.training};if(e.target.value)training[date]=e.target.value as Training;else delete training[date];update({...db,training});}}><option value="">Not tagged</option>{trainingTypes.map(t=><option key={t}>{t}</option>)}</select></label></div>
    {warning&&<p role="alert" className="mb-4 border border-warn p-3 text-warn">{warning}</p>}{notice&&<p role="status" className="mb-3 text-sm font-medium text-accent">{notice}</p>}
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1fr]">
      <section className={panel}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-2xl font-semibold">Quick add</h2><span className="text-sm font-medium text-accent">Adding to {meal}</span></div>
        <div className="mb-4 border border-line bg-paper p-3"><label className="text-sm font-medium">Log a meal in one line<textarea aria-label="Quick food text" className={field+" mt-1 py-2"} rows={2} value={quick} placeholder="180g chicken, 300g potatoes, 2 eggs" onChange={e=>{setQuick(e.target.value);setParsed([]);}}/></label><button className={button+" mt-2"} onClick={()=>setParsed(parseQuick(quick,db.foods))} disabled={!quick.trim()}>Review foods</button>
          {parsed.length>0&&<div className="mt-3 space-y-3">{parsed.map((x,i)=><div key={i} className="border-t border-line pt-2"><p className="text-sm font-medium">{x.input}</p>{x.food&&x.portion&&toGrams(x.food,x.portion)>0?<p className="text-sm text-muted">{x.food.name} · {precise(toGrams(x.food,x.portion))} g · {round(x.food.k*toGrams(x.food,x.portion)/100)} kcal</p>:<p className="text-sm text-warn">{x.reason??"Review this quantity."}</p>}{x.candidates.length>1&&<select aria-label={"Choose food for "+x.input} className={field+" mt-1"} value={x.food?.id??""} onChange={e=>setParsed(old=>old.map((p,j)=>i===j?{...p,food:p.candidates.find(f=>f.id===e.target.value)??null}:p))}><option value="">Choose food</option>{x.candidates.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>}</div>)}<button className={primary+" w-full"} disabled={!ready} onClick={()=>{if(!ready)return;add(parsed.map(x=>({food:x.food!,g:toGrams(x.food!,x.portion!),portion:x.portion!})));setQuick("");setParsed([]);}}>Log {parsed.length} foods to {meal}</button></div>}
        </div>
        <div className="flex flex-wrap gap-2"><label className="relative min-w-36 flex-1"><Search size={17} className="absolute left-3 top-3.5 text-muted"/><input ref={searchRef} aria-label="Search foods" className={field+" !pl-10"} placeholder="Search foods…" value={search} onChange={e=>setSearch(e.target.value)}/></label><select aria-label="Meal" value={meal} onChange={e=>setMeal(e.target.value as Meal)} className={field+" !w-auto"}>{meals.map(m=><option key={m}>{m}</option>)}</select></div>
        <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Food filter">{(["All foods","Frequent","Saved meals"] as const).map(t=><button key={t} aria-pressed={tab===t} onClick={()=>setTab(t)} className={button+(tab===t?" !border-ink !bg-ink !text-paper":"")}>{t}</button>)}</div>
        <div className="max-h-[480px] overflow-y-auto">
          {tab==="Saved meals"?db.recipes.filter(r=>r.name.toLowerCase().includes(search.toLowerCase())).map(r=><div key={r.id} className="flex items-center gap-2 border-b border-line py-3"><div className="min-w-0 flex-1"><p className="font-medium break-words">{r.name}</p><p className="text-sm text-muted">{round(total(r.items).k)} kcal · {r.items.length} foods</p></div><button className={primary} onClick={()=>add(r.items.map(x=>({food:x,g:x.g,portion:x.portion})))}>Log meal</button><button aria-label={"Delete saved meal "+r.name} className={button} onClick={()=>update({...db,recipes:db.recipes.filter(x=>x.id!==r.id)})}><Trash2 size={16}/></button></div>):foods.map(f=>{const last=defaultPortion(db,f),p=portions[f.id]??{amount:String(last.amount),unit:last.unit};return <FoodRow key={f.id} f={f} portion={p} onChange={v=>setPortions(old=>({...old,[f.id]:v}))} onAdd={()=>{const portion={amount:Number(p.amount),unit:p.unit};add([{food:f,g:toGrams(f,portion),portion}]);}} onEdit={()=>setCustom(f)}/>;})}
          {tab==="Saved meals"&&!db.recipes.some(r=>r.name.toLowerCase().includes(search.toLowerCase()))&&<p className="py-6 text-muted">No matching saved meals. Save one from your diary.</p>}{tab!=="Saved meals"&&!foods.length&&<p className="py-6 text-muted">No matching foods.</p>}
        </div>
        <button className={button+" mt-4 w-full"} onClick={()=>setCustom(custom?false:"new")} aria-expanded={!!custom}><Plus size={16}/> Create custom food / scan label</button>
        {custom&&<FoodForm key={custom==="new"?"new":custom.id} food={custom==="new"?undefined:custom} onSave={saveFood} onCancel={()=>setCustom(false)}/>}
      </section>
      <section className={panel}><h2 className="font-display text-2xl font-semibold">Food diary</h2>
        {meals.map(m=>{const group=entries.filter(x=>x.meal===m),previous=copyPrevious(db,date,m);return <section key={m} className="mt-5 border-t border-line pt-3">
          <h3><button type="button" aria-label={"Add food to "+m} aria-pressed={meal===m} onClick={()=>selectMeal(m)} className={"flex min-h-11 w-full items-center justify-between gap-2 border px-3 py-2 text-left "+(meal===m?"border-accent bg-paper text-accent":"border-transparent hover:border-line-strong hover:bg-paper")}><span className="font-display text-lg font-semibold">{m}</span><span className="flex items-center gap-2"><span className="font-mono text-sm text-muted">{round(total(group).k)} kcal</span><span className="inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap"><Plus size={17}/><span className="hidden sm:inline">Add food</span></span></span></button></h3>
          {group.length?group.map(x=><div key={x.entry} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="font-medium break-words">{x.name}</p><p className="text-xs text-muted">{round(x.k*x.g/100)} kcal · P {round(x.p*x.g/100)} / C {round(x.c*x.g/100)} / F {round(x.f*x.g/100)}</p>{x.portion?.unit==="serving"&&x.serving&&<p className="text-xs text-muted">{precise(x.portion.amount)} × {x.serving.label}</p>}</div><Amount initial={x.g} label={x.name+" logged grams"} onCommit={g=>edit(x.entry,g)}/><button className={button} aria-label={"Remove "+x.name} onClick={()=>remove(x.entry)}><Trash2 size={16}/></button></div>):<p className="py-3 text-sm text-muted">Nothing logged yet.</p>}
          <div className="flex flex-wrap gap-2">{!!group.length&&<button className={button} onClick={()=>{setSavingMeal(m);setMealName(m);}}>Save as meal</button>}{!!previous.length&&<button className={button} aria-label={"Copy previous "+m} onClick={()=>{if(group.length&&!window.confirm("Append yesterday’s "+m.toLowerCase()+" to the existing entries?"))return;add(previous.map(x=>({food:x,g:x.g,portion:x.portion})),m);}}><Copy size={15}/> Copy previous day ({previous.length})</button>}</div>
          {savingMeal===m&&<form className="mt-2 flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();if(!mealName.trim())return;update({...db,recipes:[...db.recipes,{id:uid(),name:mealName.trim(),items:group}]});setSavingMeal(null);}}><input className={field} aria-label="Saved meal name" required maxLength={200} value={mealName} onChange={e=>setMealName(e.target.value)}/><button className={primary}>Save</button><button type="button" className={button} onClick={()=>setSavingMeal(null)}>Cancel</button></form>}
        </section>;})}
      </section>
    </div>
    <section className={panel+" mt-5"}><h2 className="font-display text-2xl font-semibold">Fiber &amp; micronutrients</h2><p className="mt-1 text-sm text-muted">Known values only. Edit any food or scan a label to fill missing nutrients.</p><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{microKeys.map(k=>{const x=microTotal(entries,k);return <div key={k} className="border border-line p-3"><p className="text-sm text-muted">{microInfo[k].label}</p><p className="mt-1 font-display text-xl font-semibold">{x.known?precise(x.value):"—"} <span className="text-xs font-normal">{microInfo[k].unit}</span></p><p className="mt-1 text-xs text-muted">{x.known} / {x.count} entries known{x.known<x.count?" · partial":""}</p></div>;})}</div></section>
    <Trends db={db} date={date}/>
    <section className={panel+" my-5"}><h2 className="font-display text-xl font-semibold">Personal settings</h2><details className="mt-3"><summary className="cursor-pointer text-sm font-medium">Optional daily reference values</summary><form onSubmit={e=>{e.preventDefault();update({...db,targets});}} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{nutrients.map((k,i)=><label key={k} className="text-sm">{labels[i]} ({units[i]})<input type="number" min="0" step="any" className={field} value={targets[k]||""} placeholder="None" onChange={e=>setTargets({...targets,[k]:Number(e.target.value)})}/></label>)}<button className={primary}>Save references</button></form></details><div className="mt-4 flex flex-wrap gap-2"><button className={button} onClick={exportData}><Download size={16}/> Export backup</button><label className={button+" cursor-pointer"}><Upload size={16}/> Import backup<input type="file" accept=".json,application/json" className="sr-only" onChange={async e=>{const file=e.target.files?.[0];e.target.value="";if(!file)return;try{const next=parseBackup(await file.text());if(window.confirm("Replace this browser’s Fuel diary with the backup?")){update(next);setTargets(next.targets);setPortions({});setParsed([]);setNotice("Backup restored");}}catch{setWarning("Invalid backup. Your diary has not changed.");}}}/></label></div></section>
    <p className="pb-6 text-sm text-muted">Food values and default serving weights are illustrative estimates. Verify labels and raw vs cooked weights. Existing diary entries retain the nutrition values logged at the time. Export backups regularly; clearing site data removes the diary.</p>
  </section>;
}
