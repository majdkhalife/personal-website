export const nutrients = ["k", "p", "c", "f"] as const;
export type Nutrient = typeof nutrients[number];
export type Macros = Record<Nutrient, number>;
export const microInfo = {
  fiber: { label: "Fiber", unit: "g" },
  sodium: { label: "Sodium", unit: "mg" },
  potassium: { label: "Potassium", unit: "mg" },
  calcium: { label: "Calcium", unit: "mg" },
  iron: { label: "Iron", unit: "mg" },
  magnesium: { label: "Magnesium", unit: "mg" },
  vitaminC: { label: "Vitamin C", unit: "mg" },
  vitaminD: { label: "Vitamin D", unit: "µg" },
} as const;
export type MicroKey = keyof typeof microInfo;
export const microKeys = Object.keys(microInfo) as MicroKey[];
export type Micro = Partial<Record<MicroKey, number>>;
export type Serving = { label: string; grams: number };
export type Food = Macros & { id: string; name: string; micro?: Micro; serving?: Serving };
export const meals = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
export type Meal = typeof meals[number];
export type Portion = { amount: number; unit: "g" | "serving" };
export type Entry = Food & { g: number; entry: string; meal: Meal; portion?: Portion };
export type Recipe = { id: string; name: string; items: Entry[] };
export const trainingTypes = ["Rest","Easy run","Long run","Intervals","Threshold/tempo","Strength","HYROX","Mixed","Other"] as const;
export type Training = typeof trainingTypes[number];
export type FuelData = { foods: Food[]; days: Record<string, Entry[]>; targets: Macros; recipes: Recipe[]; counts: Record<string, number>; last?: Record<string, Portion>; training?: Record<string, Training> };
export const STORAGE_KEY = "fuel-v1";
const seeds: [string, number, number, number, number, number?][] = [
  ["Oats (dry)",389,16.9,66.3,6.9,10.6],["Greek yogurt 0%",59,10.3,3.6,.4],["Blueberries",57,.7,14.5,.3,2.4],["Sourdough",250,9,48,2],["Egg (whole)",143,12.6,.7,9.5,0],["Cottage cheese 0.3%",72,12,4,.3],["Chicken breast (raw)",120,22.5,0,2.6,0],["Potatoes (raw)",77,2,17.5,.1,2.1],["Rice (dry)",365,7.1,80,.7,1.3],["Salmon (raw)",208,20,0,13,0],["Banana",89,1.1,22.8,.3,2.6],["Shrimp (raw)",85,20,0,.5,0],["Lean ground beef (raw)",137,21,0,5,0],["Tuna in water (drained)",116,26,0,1,0],["Broccoli",34,2.8,6.6,.4,2.6],["Sweet potato (raw)",86,1.6,20.1,.1,3],["Ninja Creami base (estimate)",40,6,3,.4],["Pasta (dry)",371,13,75,1.5,3.2],["Olive oil",884,0,0,100,0],["Apple",52,.3,14,.2,2.4],["Strawberries",32,.7,7.7,.3,2],["Lentils (cooked)",116,9,20,.4,7.9],["Avocado",160,2,8.5,14.7,6.7]
];
const servingDefaults: Record<string, Serving> = {s3:{label:"slice",grams:40},s4:{label:"egg",grams:50},s10:{label:"banana",grams:118},s19:{label:"apple",grams:182},s22:{label:"half avocado",grams:75}};
const seedFoods = (): Food[] => seeds.map(([name,k,p,c,f,fiber], i) => ({id:"s"+i,name,k,p,c,f,...(fiber===undefined?{}:{micro:{fiber}}),...(servingDefaults["s"+i]?{serving:servingDefaults["s"+i]}:{})}));
export const blank = (): Macros => ({ k: 0, p: 0, c: 0, f: 0 });
export function initialData(): FuelData { return { foods:seedFoods(), days:{}, targets:blank(), recipes:[], counts:{},last:{},training:{} }; }
export function total(entries: Entry[]): Macros { return entries.reduce((sum, item) => { for (const key of nutrients) sum[key] += item[key] * item.g / 100; return sum; }, blank()); }
export function microTotal(entries: Entry[], key: MicroKey) { let value=0, known=0; for(const x of entries){const n=x.micro?.[key];if(n!==undefined){value+=n*x.g/100;known++;}} return {value,known,count:entries.length}; }
export function localDate(d = new Date()) { return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); }
export function shiftDate(day: string, amount: number) { const date = new Date(day+"T12:00:00"); date.setDate(date.getDate()+amount); return localDate(date); }
export const uid = () => crypto.randomUUID();
export const toGrams = (food:Food, portion:Portion) => portion.unit==="g"?portion.amount:portion.amount*(food.serving?.grams??0);
export function defaultPortion(db:FuelData, f:Food):Portion {
  const last = db.last?.[f.id];
  if(last && (last.unit==="g"||f.serving)) return last;
  for(const d of Object.keys(db.days).sort().reverse()) {
    const e = [...db.days[d]].reverse().find(x=>x.id===f.id);
    if(e) return {amount:e.g,unit:"g"};
  }
  return {amount:100,unit:"g"};
}
export function copyPrevious(db:FuelData,date:string,meal:Meal) { return (db.days[shiftDate(date,-1)]||[]).filter(e=>e.meal===meal); }
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const number = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
const positive = (x:unknown):x is number=>number(x)&&x>0;
const name = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length < 300;
const macros = (x: unknown): x is Macros => record(x) && nutrients.every(k => number(x[k]));
const serving = (x:unknown):x is Serving => record(x)&&name(x.label)&&positive(x.grams);
const micro = (x:unknown):x is Micro=>record(x)&&Object.entries(x).every(([k,v])=>microKeys.includes(k as MicroKey)&&number(v));
const portion=(x:unknown):x is Portion=>record(x)&&positive(x.amount)&&(x.unit==="g"||x.unit==="serving");
const food = (x: unknown): x is Food => record(x) && name(x.id) && name(x.name) && (x.micro===undefined||micro(x.micro)) && (x.serving===undefined||serving(x.serving)) && macros(x);
const entry = (x: unknown): x is Entry => record(x) && positive(x.g) && name(x.entry) && meals.includes(x.meal as Meal) && (x.portion===undefined||portion(x.portion)) && food(x);
const recipe = (x: unknown): x is Recipe => record(x) && name(x.id) && name(x.name) && Array.isArray(x.items) && x.items.every(entry);
export function parseBackup(raw: string): FuelData {
  const x: unknown = JSON.parse(raw);
  if (!record(x) || !Array.isArray(x.foods) || !x.foods.every(food) || !Array.isArray(x.recipes) || !x.recipes.every(recipe) || !macros(x.targets) || !record(x.days) || !Object.entries(x.days).every(([k,v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v) && v.every(entry)) || !record(x.counts) || !Object.values(x.counts).every(number) || (x.last!==undefined&&(!record(x.last)||!Object.values(x.last).every(portion))) || (x.training!==undefined&&(!record(x.training)||!Object.entries(x.training).every(([k,v])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&trainingTypes.includes(v as Training))))) throw Error("Invalid Fuel backup.");
  const db=x as FuelData;
  const defaults=seedFoods();
  const enrich=(f:Food):Food=>{const seed=defaults.find(s=>s.id===f.id&&s.name===f.name&&nutrients.every(k=>s[k]===f[k]));return seed?{...f,serving:f.serving??seed.serving,micro:{...seed.micro,...f.micro}}:f;};
  return {...db,foods:db.foods.map(enrich),days:Object.fromEntries(Object.entries(db.days).map(([d,es])=>[d,es.map(e=>({...e,...enrich(e)}))])),recipes:db.recipes.map(r=>({...r,items:r.items.map(e=>({...e,...enrich(e)}))})),last:db.last??{},training:db.training??{}};
}
const normalize=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\([^)]*\)/g,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const aliases: Record<string,string> = {chicken:"s6","chicken breast":"s6",potato:"s7",potatoes:"s7",rice:"s8",oat:"s0",oats:"s0",yogurt:"s1","greek yogurt":"s1",eggs:"s4",egg:"s4",bread:"s3",sourdough:"s3",banana:"s10",bananas:"s10",apple:"s19",apples:"s19",avocado:"s22",avocados:"s22",salmon:"s9",tuna:"s13",beef:"s12",shrimp:"s11",pasta:"s17"};
export type ParsedItem = { input:string; food:Food|null; portion:Portion|null; reason?:string; candidates:Food[] };
export function parseQuick(text:string,foods:Food[]):ParsedItem[] {
  return text.split(/[,;\n]+|\s+and\s+/i).map(s=>s.trim()).filter(Boolean).map(input=>{
    const m=input.match(/^(\d+(?:\.\d+)?)\s*(grams?\b|g\b|kg\b|oz\b|slices?\b|servings?\b|pieces?\b|containers?\b)?\s*(.+)$/i);
    const tail=input.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*(g|grams?|kg|oz|slices?|servings?|pieces?|containers?)$/i);
    if(!m&&!tail)return {input,food:null,portion:null,reason:"Enter amount and food, e.g. 180g chicken.",candidates:[]};
    const amount=Number(m?m[1]:tail![2]);const unit=(m?m[2]:tail![3])?.toLowerCase()||"";const query=normalize(m?m[3]:tail![1]).replace(/^of /,"");
    const exact=foods.filter(f=>normalize(f.name)===query);
    const alias=foods.find(f=>f.id===aliases[query]);
    const matches=exact.length?exact:alias?[alias]:foods.filter(f=>normalize(f.name).includes(query));
    const food=matches.length===1?matches[0]:null;
    const explicitMass=/^(g|grams?|kg|oz)$/.test(unit);
    const part:Portion={amount:explicitMass?amount*(unit==="kg"?1000:unit==="oz"?28.3495:1):amount,unit:explicitMass?"g":"serving"};
    if(!(amount>0&&Number.isFinite(amount)))return {input,food:null,portion:null,reason:"Enter a positive amount.",candidates:matches};
    return {input,food,portion:part,candidates:matches,reason:!food?(matches.length?"Choose a matching food.":"No matching food; create it first."):part.unit==="serving"&&!food.serving?"This food needs a serving weight or grams.":undefined};
  });
}
