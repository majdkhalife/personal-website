import type { MicroKey, Nutrient } from "./fuelData";
export type LabelValues = Partial<Record<Nutrient|MicroKey,string>>;
export function parseNutritionLabel(text:string) {
  const values:LabelValues={};
  const size = text.match(/(?:serving size|portion|per serving|par portion)[^\n]{0,50}?(\d+(?:[.,]\d+)?)\s*g\b/i);
  const rules: [Nutrient|MicroKey,RegExp,string][] = [
    ["k",/\b(?:calories|energy|énergie)\b/i,"kcal"],["p",/\b(?:protein|protéines?)\b/i,"g"],["c",/\b(?:total carbohydrate|carbohydrates?|glucides?)\b/i,"g"],["f",/\b(?:total fat|fat|lipides?)\b/i,"g"],["fiber",/\b(?:dietary fi[bb]re|dietary fiber|fi[bb]re?s?|fibres)\b/i,"g"],["sodium",/\bsodium\b/i,"mg"],["potassium",/\bpotassium\b/i,"mg"],["calcium",/\bcalcium\b/i,"mg"],["iron",/\b(?:iron|fer)\b/i,"mg"],["magnesium",/\b(?:magnesium|magnésium)\b/i,"mg"],["vitaminC",/\bvitamin[e]?\s*c\b/i,"mg"],["vitaminD",/\bvitamin[e]?\s*d\b/i,"µg"]
  ];
  for(const line of text.split(/\r?\n/)) for(const [key,pattern,unit] of rules) {
    if(values[key]!==undefined || (key==="f"&&/saturated|trans fat|saturés/i.test(line)))continue;
    const match=pattern.exec(line);if(!match)continue;const rest=line.slice(match.index+match[0].length);
    const n=rest.match(/(\d+(?:[.,]\d+)?)\s*(kcal|kj|mg|mcg|µg|μg|g)\b/i);
    if(key==="k") {const kcal=rest.match(/(\d+(?:[.,]\d+)?)\s*kcal\b/i);const simple=rest.match(/^\s*[:=]?\s*(\d+(?:[.,]\d+)?)(?![\d.,])(?:\s*$|\s*\()/);if(kcal||simple)values[key]=(kcal||simple)![1].replace(",",".");continue;}
    if(!n)continue;const input=n[2].toLowerCase();const val=Number(n[1].replace(",","."));const mg=input==="g"?val*1000:input==="mg"?val:val/1000;
    values[key]=String(Number((unit==="g"?mg/1000:unit==="mg"?mg:mg*1000).toFixed(5)));
  }
  return {values,servingGrams:size?size[1].replace(",","."):"",basis:size?"serving" as const:"100g" as const};
}
export async function scanNutritionLabel(file:File,onProgress:(message:string)=>void) {
  if(!file.type.startsWith("image/")||file.size>20*1024*1024)throw Error("Choose an image under 20 MB.");
  const {createWorker}=await import("tesseract.js");
  const base=new URL("/fuel-ocr/",location.origin).href;
  const worker=await createWorker("eng",1,{workerPath:base+"worker.min.js",corePath:base+"tesseract-core-lstm.wasm.js",langPath:base,workerBlobURL:false,logger:m=>onProgress(m.status+" "+Math.round(m.progress*100)+"%")});
  try {const {data}=await worker.recognize(file);return data.text;} finally {await worker.terminate();}
}
