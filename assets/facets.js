import {normalizeSearch} from './i18n.js';

// The dimensions describe the controls, not the available values. All choices
// are derived exclusively from each imported product's catalog metadata.
export const facetDefinitions=Object.freeze([
 {id:'categoryFilter',key:'category',all:'All categories'},
 {id:'typeFilter',key:'type',all:'All types'},
 {id:'brandFilter',key:'brand',all:'All brands'},
 {id:'attributeFilter',key:'attribute',all:'All attributes'},
 {id:'tagFilter',key:'tag',all:'All tags'},
]);
const arr=v=>Array.isArray(v)?v:[];
const fallback={
 category:p=>[p.category,...arr(p.categories)],
 type:p=>[p.type,p.kind],
 brand:p=>Array.isArray(p.brands)?p.brands:[p.brand],
 attribute:p=>arr(p.attrs),
 tag:p=>arr(p.tags),
};
const uniqueEntries=values=>{
 const terms=new Map();
 for(const entry of arr(values)){
  const label=typeof entry==='string'?entry.trim():String(entry?.label??'').trim();
  const key=typeof entry==='string'?label:String(entry?.key??label);
  if(label&&key&&!terms.has(key))terms.set(key,label);
 }
 return terms;
};

/**
 * Catalog-scoped index. Each evaluation takes a single product pass:
 * - A product matching the query and all selections contributes to results
 *   and every dimension.
 * - A product that misses exactly one selected dimension contributes only
 *   to that dimension (where it is a valid alternative).
 * - A product missing two or more dimensions contributes nowhere.
 *
 * Every dropdown therefore applies all other selections, independent of
 * selection order, without locking the selected field to a single choice.
 * Counts are distinct product counts, never counts of term assignments.
 */
export class FacetIndex{
 constructor(products){
  this.definitions=facetDefinitions;
  this.vocabulary=this.definitions.map(()=>new Map());
  this.records=products.map(product=>{
   const values=this.definitions.map((def,i)=>{
    const entries=uniqueEntries(Array.isArray(product.facetTerms?.[def.key])?product.facetTerms[def.key]:fallback[def.key](product));
    for(const [key,label] of entries)if(!this.vocabulary[i].has(key))this.vocabulary[i].set(key,label);
    return entries;
   });
   const search=normalizeSearch([product.name,product.sku,product.category,product.kind,product.type,product.description,...arr(product.categories),...arr(product.brands),product.brand,...arr(product.attrs),...arr(product.tags),...values.flatMap(terms=>[...terms.values()])].filter(Boolean).join(' '));
   return {product,values,search};
  });
 }
 // Remove obsolete selections only when a new catalog is loaded/reindexed.
 // A selection that becomes incompatible with a text search stays clearable.
 validate(selections=[]){return this.definitions.map((_,i)=>this.vocabulary[i].has(selections[i])?String(selections[i]):'')}
 evaluate(query='',selections=[],locale){
  const q=normalizeSearch(query),selected=this.validate(selections),counts=this.definitions.map(()=>new Map()),totals=this.definitions.map(()=>0),results=[];
  for(const record of this.records){
   if(q&&!record.search.includes(q))continue;
   let missed=-1,conflict=false;
   for(let i=0;i<selected.length;i++){
    if(selected[i]&&!record.values[i].has(selected[i])){
     if(missed>=0){conflict=true;break}
     missed=i;
    }
   }
   if(conflict)continue;
   if(missed<0)results.push(record.product);
   for(let i=0;i<selected.length;i++){
    if(missed>=0&&missed!==i)continue;
    totals[i]++;
    for(const key of record.values[i].keys())counts[i].set(key,(counts[i].get(key)||0)+1);
   }
  }
  const collator=new Intl.Collator(locale||undefined,{numeric:true,sensitivity:'base'});
  const facets=this.definitions.map((def,i)=>{
   const available=[...counts[i]].map(([key,count])=>({key,label:this.vocabulary[i].get(key),count}));
   // Keep an active zero-match selection visible so it can be removed.
   if(selected[i]&&!counts[i].has(selected[i]))available.push({key:selected[i],label:this.vocabulary[i].get(selected[i]),count:0});
   available.sort((a,b)=>collator.compare(a.label,b.label)||a.key.localeCompare(b.key));
   return {...def,selected:selected[i],total:totals[i],options:available};
  });
  return {results,facets,selected};
 }
}
