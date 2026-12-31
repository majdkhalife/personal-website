export const nutrients = ["k", "p", "c", "f"] as const;
export type Nutrient = typeof nutrients[number];
export type Macros = Record<Nutrient, number>;
export type Food = Macros & { id: string; name: string };
export const meals = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
export type Meal = typeof meals[number];
export type Entry = Food & { g: number; entry: string; meal: Meal };
export type Recipe = { id: string; name: string; items: Entry[] };
export type FuelData = { foods: Food[]; days: Record<string, Entry[]>; targets: Macros; recipes: Recipe[]; counts: Record<string, number> };
export const STORAGE_KEY = "fuel-v1";
const seeds: [string, number, number, number, number, number?][] = [
  ["Oats (dry)",389,16.9,66.3,6.9],["Greek yogurt 0%",59,10.3,3.6,.4],["Blueberries",57,.7,14.5,.3],["Sourdough",250,9,48,2],["Egg (whole)",143,12.6,.7,9.5],["Cottage cheese 0.3%",72,12,4,.3],["Chicken breast (raw)",120,22.5,0,2.6],["Potatoes (raw)",77,2,17.5,.1],["Rice (dry)",365,7.1,80,.7],["Salmon (raw)",208,20,0,13],["Banana",89,1.1,22.8,.3],["Shrimp (raw)",85,20,0,.5],["Lean ground beef (raw)",137,21,0,5],["Tuna in water (drained)",116,26,0,1],["Broccoli",34,2.8,6.6,.4],["Sweet potato (raw)",86,1.6,20.1,.1],["Ninja Creami base (estimate)",40,6,3,.4],["Pasta (dry)",371,13,75,1.5],["Olive oil",884,0,0,100],["Apple",52,.3,14,.2],["Strawberries",32,.7,7.7,.3],["Lentils (cooked)",116,9,20,.4],["Avocado",160,2,8.5,14.7]
];
export const blank = (): Macros => ({ k: 0, p: 0, c: 0, f: 0 });
export function initialData(): FuelData { return { foods: seeds.map(([name,k,p,c,f], i) => ({id: "s"+i,name,k,p,c,f})), days: {}, targets: blank(), recipes: [], counts: {} }; }
export function total(entries: Entry[]): Macros { return entries.reduce((sum, item) => { for (const key of nutrients) sum[key] += item[key] * item.g / 100; return sum; }, blank()); }
export function localDate(d = new Date()) { return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); }
export function shiftDate(day: string, amount: number) { const date = new Date(day+"T12:00:00"); date.setDate(date.getDate()+amount); return localDate(date); }
export const uid = () => crypto.randomUUID();
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const number = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
const name = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length < 300;
const macros = (x: unknown): x is Macros => record(x) && nutrients.every(k => number(x[k]));
const food = (x: unknown): x is Food => record(x) && name(x.id) && name(x.name) && macros(x);
const entry = (x: unknown): x is Entry => record(x) && number(x.g) && x.g > 0 && name(x.entry) && meals.includes(x.meal as Meal) && food(x);
const recipe = (x: unknown): x is Recipe => record(x) && name(x.id) && name(x.name) && Array.isArray(x.items) && x.items.every(entry);
export function parseBackup(raw: string): FuelData {
  const x: unknown = JSON.parse(raw);
  if (!record(x) || !Array.isArray(x.foods) || !x.foods.every(food) || !Array.isArray(x.recipes) || !x.recipes.every(recipe) || !macros(x.targets) || !record(x.days) || !Object.entries(x.days).every(([k,v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v) && v.every(entry)) || !record(x.counts) || !Object.values(x.counts).every(number)) throw Error("Invalid Fuel backup.");
  return x as FuelData;
}
