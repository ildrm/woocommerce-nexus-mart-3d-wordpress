import {t,locale} from './i18n.js';
// Demo catalog. All products and brands are fictional.
const groups=[
 {name:'Electronics',color:'#6eaee9',icon:'TECH',items:[
 ['Studio Wireless Headphones','Audio','Auralab',129,'Black','Bluetooth','headphones'],['Pocket Sound Speaker','Audio','Auralab',69,'Blue','Portable','speaker'],['Nova Smart Watch','Wearables','Vector',149,'Silver','Fitness','watch'],['Orbit Wireless Earbuds','Audio','Vector',89,'White','Bluetooth','earbuds'],['Pulse Mechanical Keyboard','Accessories','Vector',99,'Black','Gaming','keyboard'],['Arc Wireless Mouse','Accessories','Auralab',39,'White','Wireless','mouse'],['Pixel Mini Camera','Cameras','Optica',199,'Black','Travel','camera'],['Charge Dock Pro','Accessories','Optica',49,'Silver','Portable','box']]},
 {name:'Home & Living',color:'#dfab74',icon:'HOME',items:[
 ['Amber Table Lamp','Lighting','Haven',79,'Amber','Minimalist','lamp'],['Dune Ceramic Vase','Decor','Haven',34,'Cream','Ceramic','vase'],['Linen Lounge Cushion','Textiles','Nest & Co',29,'Sand','Organic','pillow'],['Atlas Wall Clock','Decor','Haven',49,'Brown','Minimalist','clock'],['Soft Knit Throw','Textiles','Nest & Co',59,'Beige','Organic','pillow'],['Terra Planter','Decor','Bloom',32,'Green','Ceramic','plant'],['Solis Candle','Fragrance','Bloom',24,'Amber','Relaxation','jar'],['Drift Storage Basket','Storage','Nest & Co',44,'Natural','Handmade','basket']]},
 {name:'Beauty & Care',color:'#e4a8bd',icon:'CARE',items:[
 ['Daily Glow Serum','Skincare','Lumina',32,'Pink','Vegan','bottle'],['Cloud Face Cleanser','Skincare','Lumina',21,'White','Gentle','tube'],['Botanical Hand Cream','Body Care','Verde',18,'Green','Organic','tube'],['Rose Hydration Mist','Skincare','Verde',25,'Pink','Vegan','bottle'],['Silk Repair Shampoo','Hair Care','Silka',26,'Purple','Travel','bottle'],['Pure Moisture Balm','Body Care','Silka',23,'Cream','Gentle','jar'],['Mineral SPF 50','Skincare','Lumina',29,'Orange','Daily','tube'],['Night Ritual Oil','Fragrance','Verde',39,'Amber','Organic','bottle']]},
 {name:'Sport & Outdoor',color:'#8dc497',icon:'ACTIVE',items:[
 ['Trail Runner Shoes','Footwear','Summit',119,'Orange','Outdoor','shoe'],['Flex Training Mat','Fitness','Momentum',39,'Green','Yoga','mat'],['Summit Trek Backpack','Outdoor','Summit',89,'Green','Travel','backpack'],['Hydro Steel Bottle','Accessories','Momentum',29,'Blue','Reusable','bottle'],['Lift Kettlebell 8kg','Fitness','Momentum',42,'Black','Strength','weight'],['Apex Hiking Cap','Apparel','Summit',26,'Beige','Outdoor','cap'],['Core Resistance Kit','Fitness','Momentum',32,'Purple','Strength','box'],['Trail Lantern','Outdoor','Summit',48,'Black','Camping','lamp']]},
 {name:'Fashion',color:'#b9a0ee',icon:'STYLE',items:[
 ['Essential Cotton Tee','Apparel','Forma',28,'White','Organic','shirt'],['Urban Crossbody Bag','Accessories','Forma',59,'Black','Travel','bag'],['Metro Sneakers','Footwear','Linea',94,'White','Daily','shoe'],['Studio Crew Sweatshirt','Apparel','Linea',54,'Purple','Unisex','shirt'],['Classic Denim Jacket','Apparel','Linea',89,'Blue','Unisex','shirt'],['Minimal Leather Wallet','Accessories','Forma',39,'Brown','Minimalist','box'],['Everyday Cap','Apparel','Forma',24,'Black','Daily','cap'],['City Tote Bag','Accessories','Linea',35,'Beige','Reusable','bag']]},
 {name:'Coffee & Grocery',color:'#f2c06c',icon:'PANTRY',items:[
 ['Highland Arabica Beans','Coffee','Roastworks',24,'Dark Roast','Organic','coffee'],['Cold Brew Concentrate','Coffee','Roastworks',18,'Medium Roast','Vegan','bottle'],['Matcha Green Tea','Tea','Leaf & Stone',28,'Green','Organic','tin'],['Forest Honey','Pantry','Meadow',15,'Amber','Natural','jar'],['Oat Milk Barista','Drinks','Meadow',5,'Cream','Vegan','carton'],['Cacao Dark Chocolate','Snacks','Meadow',8,'Brown','Organic','box'],['Earl Grey Tea','Tea','Leaf & Stone',13,'Black','Classic','tin'],['Origin Espresso Blend','Coffee','Roastworks',21,'Medium Roast','Daily','coffee']]}
];
const colors={Black:'#28343c',White:'#edf1e3',Silver:'#b9c8ca',Blue:'#669dcc',Amber:'#cf8e4b',Cream:'#e1d6b6',Sand:'#c8ae8a',Brown:'#91694c',Beige:'#c4b7a0',Green:'#719b74',Natural:'#bf9c72',Pink:'#e0a2b5',Purple:'#a28ad0',Orange:'#ec995e','Dark Roast':'#5e4239','Medium Roast':'#b07d50'};
export const demoProducts=groups.flatMap((g,gi)=>g.items.map((a,i)=>({id:'D'+(gi+1)+'-'+(i+1),name:a[0],category:g.name,type:'simple',kind:a[1],brand:a[2],price:a[3],currency:'USD',attrs:[('Color: '+a[4]),('Collection: '+a[5])],tags:[a[5],a[1]],shape:a[6],color:colors[a[4]]||g.color,categoryColor:g.color,icon:g.icon,description:'Explore '+a[0]+' from '+a[2]+'.',stock:true,source:'demo'})));
export const palette=['#6eaee9','#dfab74','#e4a8bd','#8dc497','#b9a0ee','#f2c06c','#78cec3','#ed936b','#d3d985','#a9b5dc','#dfa4db','#8da2c7'];
export const fixtureTypes={shelf:'Shelving',rail:'Hanging rail',podium:'Floor display',pegboard:'Tool wall',counter:'Display counter',bin:'Open bins',kiosk:'Digital catalogue'};
const text=v=>{let s=String(v??'');if(typeof DOMParser!=='undefined')return new DOMParser().parseFromString(s,'text/html').body.textContent.trim();return s.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').trim()};
const array=v=>Array.isArray(v)?v:[];
const uniq=a=>[...new Set(a.filter(Boolean))];
const num=v=>{const n=Number(v);return Number.isFinite(n)&&n>=0?n:0};
const hash=s=>{let n=2166136261;for(const c of String(s)){n^=c.codePointAt(0);n=Math.imul(n,16777619)}return n>>>0};
export const categoryColor=k=>palette[hash(k)%palette.length];
const safeURL=(v,base)=>{if(!v)return null;try{let u=new URL(v,base);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}};
const shapeRules=[
 [/refrigerat|fridge|freezer|kühlschrank|یخچال|ثلاجة|冰箱/i,'fridge'],[/washing.machine|washer|waschmaschine|لباسشویی|غسالة|洗衣机/i,'washer'],[/dishwasher|dish.washer|geschirrspüler|ظرفشویی/i,'washer'],[/oven|microwave|range cooker|backofen|فر برقی|مایکروویو/i,'oven'],[/television|smart tv|monitor|fernseher|تلویزیون/i,'tv'],
 [/mobile.phone|smartphone|iphone|android phone|handy|گوشی|موبایل|هاتف|جوال|手机/i,'phone'],[/laptop|notebook|macbook|لپ‌تاپ|لپ تاپ/i,'laptop'],[/headphone|headset|kopfhörer|هدفون/i,'headphones'],[/earbud|airpod|ایرباد/i,'earbuds'],[/keyboard|tastatur|کیبورد/i,'keyboard'],[/mouse|maus|ماوس/i,'mouse'],[/camera|kamera|دوربین/i,'camera'],[/watch|uhr|ساعت هوشمند/i,'watch'],[/speaker|lautsprecher|اسپیکر/i,'speaker'],
 [/drill|bohrmaschine|دریل|پیچ گوشتی برقی|مثقاب/i,'drill'],[/hammer|چکش/i,'hammer'],[/wrench|spanner|schraubenschlüssel|آچار/i,'wrench'],[/toolbox|tool kit|werkzeugkoffer|جعبه ابزار/i,'toolbox'],[/saw|säge|اره/i,'toolbox'],[/screw|bolt|fastener|schraube|پیچ مهره/i,'box'],
 [/dress|kleid|پیراهن زنانه/i,'dress'],[/trouser|pants|jeans|hose|شلوار|بنطال/i,'pants'],[/shirt|jacket|hoodie|sweater|blouse|coat|t.shirt|hemd|jacke|تی.?شرت|کاپشن|پیراهن|قميص|سترة/i,'shirt'],[/shoe|sneaker|boot|schuhe|کفش|حذاء/i,'shoe'],[/bag|backpack|rucksack|کیف|کوله/i,'backpack'],[/cap|hat|کلاه/i,'cap'],
 [/bottle|shampoo|serum|oil|drink|wasser|flasche|شامپو|بطری|روغن|شامبو|زيت/i,'bottle'],[/cream|cleanser|toothpaste|creme|کرم|خمیر دندان/i,'tube'],[/jar|honey|candle|عسل|شمع/i,'jar'],[/lamp|لوازم روشنایی|چراغ/i,'lamp'],[/coffee|kaffee|قهوه/i,'coffee'],[/vase|گلدان/i,'vase'],[/plant|pflanze|گیاه/i,'plant'],[/cushion|pillow|بالش/i,'pillow'],[/chair|stool|stuhl|صندلی/i,'chair'],[/sofa|couch|مبل/i,'sofa'],[/fruit|apple|orange fruit|banana|میوه|سیب|موز|فاكهة|تفاح|موز/i,'produce'],[/vegetable|potato|onion|سبزی|سیب زمینی/i,'produce'],[/milk|juice|milch|شیر|آبمیوه/i,'carton'],[/tea|چای/i,'tin']
];
export function chooseShape(p){if(p.shape)return p.shape;const value=p.name+' '+p.category+' '+p.tags.join(' ');return shapeRules.find(([rx])=>rx.test(value))?.[1]||'box'}
export function chooseFixture(p){
 if(fixtureTypes[p.fixture])return p.fixture;
 const sample=(p.name+' '+p.category+' '+p.tags.join(' ')).toLowerCase(),s=p.shape;
 if(p.virtual||p.downloadable||['external','subscription','grouped'].includes(p.type)&&p.virtual)return 'kiosk';
 if(['fridge','washer','oven','chair','sofa','tv'].includes(s)||Math.max(p.dimensions?.height||0,p.dimensions?.width||0,p.dimensions?.length||0)>=1.0)return 'podium';
 if(['shirt','pants','dress'].includes(s)||s==='box'&&/apparel|clothing|fashion|bekleidung|پوشاک|لباس|服装/.test(sample))return 'rail';
 if(['drill','hammer','wrench','toolbox'].includes(s)||/industrial.tool|hardware|werkzeug|ابزار صنعتی|ابزارآلات|五金/.test(sample))return 'pegboard';
 if(['phone','laptop','watch','camera','earbuds','headphones'].includes(s)||/mobile|jewel|smartphone|phone|schmuck|موبایل|طلا|جواهر/.test(sample))return 'counter';
 if(s==='produce'||/fresh produce|vegetable|fruit|bulk food|obst|gemüse|میوه|سبزیجات/.test(sample))return 'bin';
 return 'shelf';
}
const terms=a=>array(a).map(v=>typeof v==='string'?{name:text(v),key:'name:'+text(v)}:{id:v.id??v.term_id,parent:Number(v.parent||0),depth:Number(v.depth||0),assigned:v.assigned!==false,name:text(v.name??v.title??v.label??v.slug),slug:v.slug,key:v.id!=null?'id:'+v.id:v.term_id!=null?'id:'+v.term_id:'name:'+text(v.name??v.title??v.label??v.slug),path:text(v.path||'')}).filter(v=>v.name);
const dimensionFactors={m:1,cm:.01,mm:.001,in:.0254,ft:.3048,yd:.9144};
function dimensions(raw,meta){let d=raw.dimensions||{},unit=raw.dimension_unit||d.unit||meta.dimension_unit||'cm',factor=dimensionFactors[unit]||.01;return {length:num(d.length)*factor,width:num(d.width)*factor,height:num(d.height)*factor,unit:'m'}}
export function normalizeProducts(raw,meta={},base='https://example.invalid'){
 const allCats=new Map(terms(meta.categories).map(c=>[c.key,c]));
 for(const p of raw)for(const cat of terms(p.categories)){const known=allCats.get(cat.key);allCats.set(cat.key,{...known,...cat,parent:cat.parent||known?.parent||0,depth:Math.max(cat.depth||0,known?.depth||0),path:cat.path||known?.path||''})}
 function lineage(t){const seen=new Set(),a=[];let c=allCats.get(t.key)||t;while(c&&!seen.has(c.key)){seen.add(c.key);a.unshift(c);c=c.parent?allCats.get('id:'+c.parent):null}return a}
 const list=[],seen=new Set();
 for(const rawP of raw){if(!rawP||rawP.id==null||seen.has(String(rawP.id)))continue;seen.add(String(rawP.id));
  const cats=terms(rawP.categories);const candidates=cats.filter(c=>c.assigned!==false);
  let primary=[...(candidates.length?candidates:cats)].sort((a,b)=>Math.max(b.depth,lineage(b).length)-Math.max(a.depth,lineage(a).length)||a.name.localeCompare(b.name))[0];
  if(!primary)primary={key:'uncategorized',name:t('Uncategorized'),path:'',parent:0};
  const known=allCats.get(primary.key)||primary,path=known.path||lineage(primary).map(v=>v.name).join(' / ')||primary.name;
  const catNames=uniq(cats.flatMap(c=>[...lineage(c).map(t=>t.name),c.path,c.name]).concat([primary.name,path]));
  const categoryFacets=new Map();
  for(const cat of [...cats,primary])for(const member of lineage(cat)){
   const label=member.path||lineage(member).map(v=>v.name).join(' / ')||member.name;
   categoryFacets.set(member.key,{key:member.key,label});
  }
  const attributeFacets=array(rawP.attributes).flatMap(a=>{
   const name=text(a.name||a.label||a.slug),attributeKey=text(a.taxonomy||a.slug||(a.id?'id:'+a.id:name));
   if(!name)return [];
   return terms(a.terms||a.options).map(term=>({key:JSON.stringify([attributeKey,term.key]),label:name+': '+term.name}));
  });
  const attributes=attributeFacets.map(a=>a.label);
  const brandTerms=terms(rawP.brands||rawP.extensions?.brands),brandNames=uniq(brandTerms.map(b=>b.name).concat(attributes.filter(a=>/^(brand|manufacturer|marke|برند|مارک|品牌):/i.test(a)).map(a=>a.slice(a.indexOf(':')+2))));
  const brandFacets=brandNames.map(name=>({key:brandTerms.find(b=>b.name===name)?.key||'name:'+name,label:name}));
  const tagTerms=terms(rawP.tags),tags=uniq(tagTerms.map(t=>t.name)),priceData=rawP.prices||{},minor=Number(priceData.currency_minor_unit??2),price=num(priceData.price)/10**Math.max(0,Math.min(8,Number.isFinite(minor)?minor:2));
  const hasPrice=priceData.price!==''&&priceData.price!=null,range=priceData.price_range,divisor=10**Math.max(0,Math.min(8,Number.isFinite(minor)?minor:2));
  const images=uniq(array(rawP.images).map(i=>safeURL(typeof i==='string'?i:i.src||i.thumbnail,base))).filter(Boolean);
  const p={id:String(rawP.id),name:text(rawP.name)||'Product '+rawP.id,sku:text(rawP.sku),category:path,categoryKey:primary.key,categories:catNames,type:text(rawP.type)||'product',kind:text(rawP.kind)||text(rawP.type)||'Product',brand:brandNames[0]||'',brands:brandNames,price,hasPrice,priceRange:range?{min:num(range.min_amount)/divisor,max:num(range.max_amount)/divisor}:null,purchasable:rawP.is_purchasable!==false,requiresOptions:!!rawP.requires_options,currency:text(priceData.currency_code||meta.currency||'USD'),attrs:uniq(attributes),tags,categoryColor:categoryColor(primary.key),color:palette[hash(rawP.id+':'+primary.key)%palette.length],description:text(rawP.short_description||rawP.description).slice(0,900),stock:rawP.is_in_stock!==false,images,image:images[0]||null,displayImage:safeURL(rawP.images?.[0]?.thumbnail,base)||images[0]||null,link:safeURL(rawP.permalink,base),dimensions:dimensions(rawP,meta),fixture:text(rawP.fixture||rawP.extensions?.nexus_mart?.fixture),virtual:!!rawP.virtual,downloadable:!!rawP.downloadable,source:'woo'};
  p.facetTerms={category:[...categoryFacets.values()],type:uniq([p.type,p.kind]).map(value=>({key:value,label:value})),brand:brandFacets,attribute:attributeFacets,tag:tagTerms.map(term=>({key:term.key,label:term.name}))};
  p.shape=chooseShape(p);p.fixture=chooseFixture(p);list.push(p)
 }
 return list
}
// A catalog is fetched page by page until the server declares the last page or returns
// a short/empty page. Repeated pages fail visibly rather than silently truncating data.
async function allPages(url,{signal,onProgress,perPage=50,kind='products',optional=false}={}){
 let page=1,totalPages=null,total=null,metadata={},items=[],keys=new Set();
 for(;;page++){
  if(signal?.aborted)throw new DOMException('Load cancelled','AbortError');
  const next=new URL(url);next.searchParams.set('per_page',String(perPage));next.searchParams.set('page',String(page));
  const res=await fetch(next,{headers:{Accept:'application/json'},cache:'no-store',signal:signal&&typeof AbortSignal.any==='function'?AbortSignal.any([signal,AbortSignal.timeout(30000)]):signal||AbortSignal.timeout(30000)});
  if(!res.ok){
   if(page>1&&totalPages===null&&res.status===400){const error=await res.json().catch(()=>({}));if(/invalid_page|page_number|invalid_page_number/i.test(error.code||''))break}
   throw Error(kind+' endpoint returned HTTP '+res.status+'. Check the store URL and access permissions.')
  }
  const data=await res.json(),list=Array.isArray(data)?data:data?.items;
  if(!Array.isArray(list))throw Error('The '+kind+' endpoint did not return a catalogue.');
  const pages=Number((Array.isArray(data)?null:data.total_pages)??res.headers.get('X-WP-TotalPages')),count=Number((Array.isArray(data)?null:data.total)??res.headers.get('X-WP-Total'));
  if(Number.isFinite(pages)&&pages>0)totalPages=pages;if(Number.isFinite(count)&&count>=0&&(count>0||list.length===0))total=count;
  if(!Array.isArray(data)&&data.store)metadata={...metadata,...data.store};
  let added=0;for(const item of list){if(item?.id==null)continue;const key=String(item.id);if(!keys.has(key)){keys.add(key);items.push(item);added++}}
  onProgress?.({kind,loaded:items.length,total,page,pages:totalPages});
  if(totalPages!==null&&page>=totalPages)break;
  if(totalPages===null&&list.length<perPage)break;
  if(list.length>0&&added===0)throw Error('The server repeated a catalogue page. No partial catalog has been substituted.');
  if(totalPages===null&&list.length===0)break;
 }
 return {items,metadata,total,totalPages}
}
export async function fetchWoo(base,{endpoint=null,signal,onProgress}={}){
 const root=new URL(base);if(!['https:','http:'].includes(root.protocol)||root.username||root.password)throw Error('Enter a valid public HTTP(S) store URL.');
 const normalized=root.origin+root.pathname.replace(/\/$/,'');
 let url=new URL(endpoint||normalized+'/wp-json/wc/store/v1/products');
 if(endpoint&&url.origin!==location.origin)throw Error('The WordPress adapter must be on the same origin as the game.');
 const result=await allPages(url,{signal,onProgress,kind:'products'});
 const meta={name:root.hostname,...result.metadata};meta.name=text(meta.name)||root.hostname;
 // The custom WordPress adapter supplies category paths directly. For a standard
 // Store API connection, ask for the category tree if the server makes it public.
 if(!endpoint&&result.items.length){try{const cats=await allPages(new URL(normalized+'/wp-json/wc/store/v1/products/categories'),{signal,kind:'categories'});meta.categories=cats.items}catch(e){if(signal?.aborted)throw e}}
 const products=normalizeProducts(result.items,meta,normalized+'/');
 return {products,base:normalized,meta,reportedTotal:result.total??products.length}
}
export function money(p){if(p.hasPrice===false)return t('See product');const fmt=n=>{try{return new Intl.NumberFormat(locale,{style:'currency',currency:p.currency||'USD'}).format(n)}catch{return (p.currency||'')+' '+Number(n).toFixed(2)}};return p.priceRange&&p.priceRange.min!==p.priceRange.max?fmt(p.priceRange.min)+' – '+fmt(p.priceRange.max):fmt(p.price)}
export function prepareDemo(products){return products.map(p=>{const n={...p,categoryKey:p.categoryKey||'demo:'+p.category,categories:p.categories||[p.category],brands:p.brand?[p.brand]:[],dimensions:p.dimensions||{},images:[],tags:p.tags||[],attrs:p.attrs||[]};n.facetTerms={category:uniq(n.category.split(' / ').map((_,i)=>n.category.split(' / ').slice(0,i+1).join(' / '))).map(label=>({key:label,label})),type:uniq([n.type,n.kind]).map(label=>({key:label,label})),brand:n.brands.map(label=>({key:label,label})),attribute:n.attrs.map(label=>({key:label,label})),tag:n.tags.map(label=>({key:label,label}))};n.fixture=chooseFixture(n);return n})}
// Optional sample businesses exist only in explicit preview mode.
const scenarios={
 mixed:{name:'Nexus Mart',products:demoProducts},
 fashion:{name:'Forma Clothing',data:[['Women / Tops','Cotton blouse','Moda','shirt','White'],['Women / Dresses','Midi summer dress','Linen Studio','dress','Green'],['Women / Dresses','Evening dress','Forma','dress','Black'],['Men / Shirts','Oxford shirt','Linea','shirt','Blue'],['Men / Trousers','Straight jeans','Linea','pants','Blue'],['Men / Outerwear','Utility jacket','Forma','shirt','Sand'],['Accessories / Bags','Canvas tote bag','Linea','bag','Cream'],['Footwear','Canvas sneakers','Moda','shoe','White']]},
 appliances:{name:'Haven Appliances',data:[['Kitchen / Refrigerators','French-door refrigerator','Nord','fridge','Silver'],['Kitchen / Refrigerators','Compact fridge','Nord','fridge','White'],['Laundry / Washers','Front-load washing machine','Pure','washer','White'],['Laundry / Dryers','Heat pump dryer','Pure','washer','Silver'],['Kitchen / Cooking','Built-in oven','Haven','oven','Black'],['Kitchen / Cooking','Microwave oven','Haven','oven','Silver'],['Living / Displays','Smart television','Vector','tv','Black'],['Small appliances','Countertop lamp','Haven','lamp','Amber']]},
 grocery:{name:'Fresh Market',data:[['Fresh / Fruit','Orchard apples','Meadow','produce','Green'],['Fresh / Fruit','Blood oranges','Meadow','produce','Orange'],['Fresh / Vegetables','Organic potatoes','Field','produce','Brown'],['Fresh / Vegetables','Garden peppers','Field','produce','Green'],['Pantry / Coffee','Whole bean coffee','Roastworks','coffee','Brown'],['Pantry / Tea','Green tea tin','Leaf','tin','Green'],['Drinks / Milk','Oat milk','Meadow','carton','Cream'],['Pantry / Honey','Wildflower honey','Field','jar','Amber']]},
 industrial:{name:'Forge Tools',data:[['Power tools / Drills','Cordless drill','Forge','drill','Orange'],['Power tools / Drills','Hammer drill','Forge','drill','Black'],['Hand tools / Hammers','Claw hammer','Titan','hammer','Brown'],['Hand tools / Wrenches','Combination wrench','Titan','wrench','Silver'],['Storage / Cases','Heavy duty toolbox','Forge','toolbox','Black'],['Fasteners','Hex bolts assortment','Titan','box','Silver'],['Hand tools / Wrenches','Ratchet wrench','Forge','wrench','Silver'],['Safety / Equipment','Industrial work kit','Titan','box','Orange']]},
 mobile:{name:'Vector Mobile',data:[['Phones / Smartphones','Studio smartphone','Vector','phone','Black'],['Phones / Smartphones','Nova smartphone','Vector','phone','Silver'],['Phones / Smartphones','Arc smartphone','Orbit','phone','Blue'],['Computing / Tablets','Portable tablet','Orbit','phone','Silver'],['Accessories / Audio','Wireless earbuds','Auralab','earbuds','White'],['Accessories / Audio','Studio headphones','Auralab','headphones','Black'],['Wearables / Smartwatches','Fitness watch','Vector','watch','Silver'],['Accessories / Power','Charging dock','Orbit','box','White']]},
 care:{name:'Lumina Care',data:[['Skin / Cleansers','Daily face cleanser','Lumina','tube','Pink'],['Skin / Serums','Hydrating serum','Lumina','bottle','Amber'],['Body / Moisturisers','Botanical body cream','Verde','jar','Cream'],['Body / Hand care','Hand cream','Verde','tube','Green'],['Hair / Shampoo','Repair shampoo','Silka','bottle','Purple'],['Hair / Conditioner','Silk conditioner','Silka','bottle','White'],['Fragrance','Rose mist','Verde','bottle','Pink'],['Sun / Protection','Mineral SPF','Lumina','tube','Orange']]}
};
export const demoChoices=Object.entries(scenarios).map(([id,v])=>({id,name:v.name}));
export function getDemo(id='mixed'){const scenario=scenarios[id]||scenarios.mixed;const products=scenario.products||scenario.data.map((a,i)=>({id:id+'-'+i,name:a[1],category:a[0],categories:a[0].split(' / '),kind:a[0].split(' / ').at(-1),type:'simple',brand:a[2],shape:a[3],color:colors[a[4]]||palette[i%palette.length],categoryColor:categoryColor(a[0]),attrs:['Color: '+a[4]],tags:[a[0].split(' / ')[0]],price:15+i*11,currency:'USD',stock:true,source:'demo'}));return {products:prepareDemo(products),meta:{name:scenario.name},base:''}}
