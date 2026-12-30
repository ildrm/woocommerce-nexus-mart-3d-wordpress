import {getDemo,demoChoices,fetchWoo,money,fixtureTypes} from './catalog.js';
import {planCatalog,floorName} from './layout.js';
import {StoreWorld,productPreview} from './world.js';
import {t,number,captureStatic,setLocale,locale,direction} from './i18n.js';
import {WooCart,sameOriginUrl} from './commerce.js';
import {FacetIndex,facetDefinitions} from './facets.js';
import {avatars,getAvatar,defaultAvatar,AvatarPreview,loadLicensedAvatar,prepareRealAvatar,realAvatarReady} from './avatars.js';
import {readPad,HandControls} from './input.js';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const safeUrl=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}};
const query=new URL(location.href).searchParams,configuredStore=safeUrl(query.get('store')),configuredEndpoint=safeUrl(query.get('endpoint')),embedded=!!configuredStore;
const cartEndpoint=embedded?sameOriginUrl(query.get('cart_api')):null,checkoutUrl=embedded?sameOriginUrl(query.get('checkout')):null,nativeCartUrl=embedded?sameOriginUrl(query.get('cart_page')):null;
let nativeCart=null,nativeState=null,cartBusy=false,cartError='',returnFocus=null;
const storageKey='nexus3d-ui:'+location.pathname;function pref(name,fallback){try{return localStorage.getItem(storageKey+':'+name)||fallback}catch{return fallback}}function savePref(name,v){try{localStorage.setItem(storageKey+':'+name,v)}catch{}}
let languageChoice=pref('language','auto'),directionChoice=pref('direction','auto'),activityChoice=pref('activity',matchMedia('(prefers-reduced-motion: reduce)').matches?'off':'on');
function resolveLocale(meta={}){const lang=languageChoice==='auto'?(query.get('locale')||meta.locale||navigator.language||'en'):languageChoice;const dir=directionChoice==='auto'&&languageChoice==='auto'?(query.get('direction')||meta.direction||'auto'):directionChoice;return setLocale(lang,dir,languageChoice==='auto'?meta.ui_translations:{})}
captureStatic();resolveLocale();

let initial=embedded?{products:[],meta:{name:new URL(configuredStore).hostname},base:configuredStore}:getDemo('mixed');
let products=initial.products,metadata=initial.meta,storeBase=initial.base,plan=planCatalog(products),world,activeFloor=0,mapFloor=0,selectedProduct=null,focused=null,destination=null,filtered=products,matchedIds=new Set(products.map(p=>p.id)),matchedCounts=new Map(),activeOverlay=null,toastTimer,keys=new Set(),runningToggle=false,cart=new Map(),quality='high',loadController=null,resultPage=0;
const pageSize=60;
const hide=(id,on=true)=>$(id).classList.toggle('hidden',on);
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3100)}
function dismiss(){hide('introCard')}
$('dismissIntro').onclick=dismiss;
const filterIds=facetDefinitions.map(def=>def.id);
let facetIndex=new FacetIndex(products),facetSelection=filterIds.map(()=> '');
function buildFilters({selection=[],query=''}={}){
 facetIndex=new FacetIndex(products);facetSelection=facetIndex.validate(selection);$('productSearch').value=query;applyFilters();
}
function renderFacets(facets){
 for(const facet of facets){
  const select=$(facet.id),all=new Option(t(facet.all)+' ('+number(facet.total)+')','');
  const options=facet.options.map(({key,label,count})=>new Option((facet.key==='type'?t(label):label)+' ('+number(count)+')',key));
  // Do not disable a selected zero-match value: the shopper can remove it.
  select.replaceChildren(all,...options);select.value=facet.selected;select.disabled=!facet.options.length&&!facet.selected;
  select.classList.toggle('facet-active',!!facet.selected);select.classList.toggle('facet-empty',!!facet.selected&&facet.options.some(opt=>opt.key===facet.selected&&!opt.count));
 }
 $('clearFilters').disabled=!facetSelection.some(Boolean)&&!$('productSearch').value;
}
function updateFloorOptions(){
 const select=$('mapFloor');const selected=String(mapFloor);select.replaceChildren(...plan.floors.map(f=>new Option(floorName(f.floor)+' · '+number(matchedCounts.get(f.floor)||0)+(f.floor===activeFloor?' · '+t('You'):''),String(f.floor))));select.value=selected;
}
function applyFilters(){
 const evaluated=facetIndex.evaluate($('productSearch').value,facetSelection,locale);
 facetSelection=evaluated.selected;filtered=evaluated.results;renderFacets(evaluated.facets);
 matchedIds=new Set(filtered.map(p=>p.id));matchedCounts=new Map();if(destination?.product&&!matchedIds.has(destination.product.id)){destination=null;updateDestination()}
 for(const p of filtered){const f=plan.index.get(p.id)?.floor;if(f!=null)matchedCounts.set(f,(matchedCounts.get(f)||0)+1)}
 if(filtered.length&&!(matchedCounts.get(mapFloor)||0)&&filtered.length!==products.length){mapFloor=plan.index.get(filtered[0].id)?.floor||0}
 resultPage=0;updateFloorOptions();renderResults();renderMaps()
}
function renderResults(){
 const start=resultPage*pageSize,count=filtered.length;$('resultCount').textContent=t(count===1?'{n} product':'{n} products',{n:number(count)});$('mapResults').replaceChildren();$('mapResults').scrollTop=0;
 if(!count){let p=document.createElement('p');p.className='muted';p.textContent=products.length?t('No matching products. Try a different filter.'):t('This catalog has no published products to display.');$('mapResults').append(p)}
 for(const p of filtered.slice(start,start+pageSize)){const pos=plan.index.get(p.id);const b=document.createElement('button');b.className='result'+(destination?.product?.id===p.id?' selected':'');b.dataset.id=p.id;b.innerHTML='<span class="result-color" style="background:'+esc(p.categoryColor)+'"></span><span class="result-details"><strong>'+esc(p.name)+'</strong><small>'+esc(pos?floorName(pos.floor):'')+' · '+esc(p.category)+(p.brand?' · '+esc(p.brand):'')+'</small></span><span class="result-price">'+esc(money(p))+'</span>';b.onclick=()=>{if(pos)chooseDestination({x:pos.walkX,z:pos.walkZ,face:pos,product:p,name:p.name+' · '+floorName(pos.floor),floor:pos.floor})};$('mapResults').append(b)}
 hide('resultPages',count<=pageSize);$('prevResults').disabled=resultPage===0;$('nextResults').disabled=start+pageSize>=count;$('resultPageInfo').textContent=t('{a}–{b} of {n}',{a:number(count?start+1:0),b:number(Math.min(start+pageSize,count)),n:number(count)});
}
$('prevResults').onclick=()=>{resultPage=Math.max(0,resultPage-1);renderResults()};$('nextResults').onclick=()=>{if((resultPage+1)*pageSize<filtered.length){resultPage++;renderResults()}};
$('mapFloor').onchange=e=>{mapFloor=Number(e.target.value)||0;destination=null;updateDestination();renderMaps()};
function clearFilters(){facetSelection=filterIds.map(()=> '');$('productSearch').value='';destination=null;updateDestination();applyFilters()}
filterIds.forEach((id,i)=>$(id).addEventListener('change',()=>{facetSelection[i]=$(id).value;applyFilters()}));$('productSearch').addEventListener('input',applyFilters);$('clearFilters').onclick=clearFilters;
function openOverlay(id,focusSearch=false){dismiss();keys.clear();world?.stopMovement();if(!activeOverlay)returnFocus=document.activeElement;if(activeOverlay)hide(activeOverlay);activeOverlay=id;hide(id,false);if(id==='mapOverlay'){destination=null;mapFloor=activeFloor;updateDestination();applyFilters();requestAnimationFrame(()=>{renderMaps();if(focusSearch)$('productSearch').focus()})}if(id==='cartOverlay'){renderCart();if(nativeCart)runCart(()=>nativeCart.refresh())}if(id==='settingsOverlay')$('storeUrl').value=storeBase;if(id==='avatarOverlay')openAvatarStudio();requestAnimationFrame(()=>{if(!focusSearch)$(id).querySelector('button:not([disabled]),input,select')?.focus()})}
function closeOverlay(){if(!activeOverlay)return;hide(activeOverlay);world?.stopMovement();activeOverlay=null;document.activeElement?.blur();returnFocus?.focus?.();returnFocus=null}
document.querySelectorAll('[data-close]').forEach(x=>x.onclick=closeOverlay);
document.querySelectorAll('.overlay').forEach(x=>x.addEventListener('pointerdown',e=>{if(e.target===x)closeOverlay()}));
$('mapBtn').onclick=()=>openOverlay('mapOverlay');$('miniMapBtn').onclick=()=>openOverlay('mapOverlay');$('introMap').onclick=()=>openOverlay('mapOverlay');$('searchLaunch').onclick=()=>openOverlay('mapOverlay',true);$('cartBtn').onclick=()=>openOverlay('cartOverlay');$('settingsBtn').onclick=()=>openOverlay('settingsOverlay');
function chooseDestination(dest){destination=dest;mapFloor=dest.floor??activeFloor;updateFloorOptions();updateDestination();document.querySelectorAll('.result').forEach(b=>b.classList.toggle('selected',b.dataset.id===dest.product?.id));renderMaps()}
function updateDestination(){$('destText').textContent=destination?destination.name:t('Choose a destination');$('teleportBtn').disabled=!destination}
function goFloor(f){if(f===activeFloor)return;activeFloor=f;world.rebuild(plan.floors[f],metadata);world.setActivity(activityChoice==='on');focused=null;closeInspect();currentZone='';$('miniFloorName').textContent=floorName(f);updateFloorOptions()}
$('teleportBtn').onclick=()=>{if(!destination)return;const dest=destination;world.wide=false;world.avatarView=false;goFloor(dest.floor??activeFloor);world.teleport(dest.x,dest.z,dest.face);closeOverlay();toast(t('Teleported to {name}',{name:dest.name}));if(dest.product)inspect(dest.product);else{closeInspect();if(dest.service==='checkout')openOverlay('cartOverlay')}renderMaps()};
$('homeBtn').onclick=()=>{goFloor(0);world.wide=false;world.avatarView=false;world.distance=7.7;world.height=4.4;world.teleport(plan.floors[0].entrance.x,plan.floors[0].entrance.z);world.yaw=0;world.heading=Math.PI;world.updateCamera(true);closeInspect();dismiss();toast(t('Returned to the main entrance'))};
function cycleCamera(){if(world.avatarView){world.avatarView=false;world.wide=false}else if(world.wide){world.wide=false;world.avatarView=true}else{world.wide=true;world.avatarView=false}world.updateCamera(true);toast(t(world.avatarView?'Avatar view':world.wide?'Wide store view':'Third-person view'))}
$('cameraBtn').onclick=cycleCamera;
const mapTransforms=new Map();
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function drawMap(canvas,mini=false){
 if(!world||canvas.getBoundingClientRect().width<1)return;const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2),w=Math.max(1,r.width),h=Math.max(1,r.height),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.fillStyle='#0b1a1e';c.fillRect(0,0,w,h);
 const l=mini?world.layout:plan.floors[mapFloor],space=mini?10:24,scale=Math.min((w-2*space)/(l.maxX-l.minX),(h-2*space)/(l.maxZ-l.minZ)),left=(w-(l.maxX-l.minX)*scale)/2,top=(h-(l.maxZ-l.minZ)*scale)/2;
 const X=x=>left+(x-l.minX)*scale,Y=z=>top+(z-l.minZ)*scale;
 mapTransforms.set(canvas,{X,Y,scale,left,top,l});
 const rect=(x,z,ww,dd,fill,stroke,radius=0)=>{roundRect(c,X(x-ww/2),Y(z-dd/2),ww*scale,dd*scale,radius);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=mini?.6:1;c.stroke()}};
 rect(0,(l.minZ+l.maxZ)/2,l.maxX-l.minX,l.maxZ-l.minZ,'#142c31','#59766f',4);
 c.save();c.beginPath();c.rect(left,top,(l.maxX-l.minX)*scale,(l.maxZ-l.minZ)*scale);c.clip();c.strokeStyle='#a4c1af0b';c.lineWidth=1;for(let x=l.minX;x<=l.maxX;x+=2){c.beginPath();c.moveTo(X(x),top);c.lineTo(X(x),Y(l.maxZ));c.stroke()}for(let z=l.minZ;z<=l.maxZ;z+=2){c.beginPath();c.moveTo(left,Y(z));c.lineTo(X(l.maxX),Y(z));c.stroke()}
 rect(0,(l.minZ+l.maxZ)/2,l.concourse,l.maxZ-l.minZ,'#8aad8e13',null);c.strokeStyle='#baf77949';c.setLineDash([4,5]);c.beginPath();c.moveTo(X(0),Y(l.minZ));c.lineTo(X(0),Y(l.maxZ));c.stroke();c.setLineDash([]);
 const matched=matchedIds,active=filtered.length!==products.length;
 for(const z of l.zones){
   const count=z.products.filter(p=>matched.has(p.id)).length,alpha=active&&!count?'19':'3a';rect(z.x,z.z,z.width,z.depth,z.color+alpha,z.color+(active&&!count?'45':'a0'),mini?2:5);
   for(const rack of z.racks){rect(rack.x,rack.z,rack.width,rack.depth,z.color+(active&&!count?'38':'93'),null,mini?1:2)}
   c.fillStyle=active&&!count?'#6c8581':'#dbe8e1';c.font='700 '+Math.max(mini?6:8,Math.min(mini?10:14,scale*1.1))+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(z.name,X(z.x),Y(z.z-.1),Math.max(2,z.width-.5)*scale);
   if(!mini&&count){c.fillStyle='#b9c9c1';c.font='10px system-ui';c.fillText(t(count===1?'{n} product':'{n} products',{n:number(count)}),X(z.x),Y(z.z+.98),14*scale)}
 }
 if(!mini)for(const pos of l.zones.flatMap(z=>z.racks.flatMap(r=>r.positions))){if(!matchedIds.has(pos.product.id))continue;c.beginPath();c.arc(X(pos.x),Y(pos.z),Math.max(2,Math.min(4,scale*.4)),0,Math.PI*2);c.fillStyle='#ffc56c';c.fill()}
 // Entrance and checkout kiosks.
 rect(l.information.x,l.information.z+2,6.7,2.5,'#7296aa88',null,2);rect(l.checkout.x,l.checkout.z+2,6.7,2.5,'#9bc38088',null,2);c.font='700 '+Math.max(6,Math.min(11,scale))+'px system-ui';c.fillStyle='#99b3ac';c.fillText(t('Entrance'),X(0),Y(l.maxZ-1.5),10*scale);if(!mini){c.fillText(t('Information'),X(l.information.x),Y(l.information.z+2),7*scale);c.fillText(t('Checkout'),X(l.checkout.x),Y(l.checkout.z+2),7*scale)};
 if(!mini&&destination&&destination.floor===l.floor){let px=X(destination.x),pz=Y(destination.z);c.strokeStyle='#f1cb7c';c.lineWidth=2;if(l.floor===activeFloor){c.setLineDash([4,4]);c.beginPath();c.moveTo(X(world.player.x),Y(world.player.z));c.lineTo(px,pz);c.stroke();c.setLineDash([]);}c.beginPath();c.arc(px,pz,8,0,Math.PI*2);c.strokeStyle='#f8d284';c.stroke();c.beginPath();c.arc(px,pz,3.5,0,Math.PI*2);c.fillStyle='#f8d284';c.fill()}
 if(l.floor===activeFloor){let px=X(world.player.x),py=Y(world.player.z);c.save();c.translate(px,py);c.rotate(-world.heading+Math.PI);c.fillStyle='#baf77933';c.beginPath();c.arc(0,0,mini?11:16,0,Math.PI*2);c.fill();c.fillStyle='#baf779';c.beginPath();c.moveTo(0,mini?-7:-10);c.lineTo(mini?5:7,mini?5:7);c.lineTo(0,mini?3:4);c.lineTo(mini?-5:-7,mini?5:7);c.closePath();c.fill();c.restore();}c.restore();
}
function renderMaps(){if(!world)return;drawMap($('miniMap'),true);if(activeOverlay==='mapOverlay')drawMap($('fullMap'))}
$('fullMap').addEventListener('pointerdown',e=>{
 const canvas=$('fullMap'),m=mapTransforms.get(canvas);if(!m)return;const bounds=canvas.getBoundingClientRect();const x=(e.clientX-bounds.left-m.left)/m.scale+m.l.minX,z=(e.clientY-bounds.top-m.top)/m.scale+m.l.minZ;if(x<m.l.minX||x>m.l.maxX||z<m.l.minZ||z>m.l.maxZ)return;
 for(const [service,point] of [['checkout',m.l.checkout],['information',m.l.information]]){if(Math.hypot(x-point.x,z-point.z-2)<4){chooseDestination({x:point.x,z:point.z-1,face:{x:point.x,z:point.z+2},name:floorName(m.l.floor)+' · '+t(service==='checkout'?'Checkout':'Information'),floor:m.l.floor,service});return}}
 let product=null,min=1.0;for(const pos of m.l.zones.flatMap(v=>v.racks.flatMap(r=>r.positions))){if(!matchedIds.has(pos.product.id))continue;const d=Math.hypot(pos.x-x,pos.z-z);if(d<min){min=d;product=pos}}if(product){chooseDestination({x:product.walkX,z:product.walkZ,product:product.product,face:product,name:product.product.name+' · '+floorName(product.floor),floor:product.floor});return}
 let zone=m.l.zones.find(v=>Math.abs(v.x-x)<=v.width/2&&Math.abs(v.z-z)<=v.depth/2),n=m.l.floor===activeFloor?world.nearestWalkable(x,z):{x,z};chooseDestination({...n,floor:m.l.floor,name:floorName(m.l.floor)+' · '+(zone?zone.name:t('Concourse'))});
});
function inspect(p){if(!p)return;dismiss();selectedProduct=p;const pos=plan.index.get(p.id),panel=$('inspectPanel');
 const link=safeUrl(p.link),canBuy=p.stock&&p.purchasable!==false&&p.hasPrice!==false,canDirect=p.source==='demo'||(nativeCart&&p.type==='simple'&&!p.requiresOptions),action=canDirect?t('Add to bag'):t(p.type==='variable'||p.requiresOptions?'Choose options in WooCommerce':'Open product to purchase');
 const row=(label,value)=>'<div class="property"><span>'+esc(t(label))+'</span><strong dir="auto">'+esc(value)+'</strong></div>';
 panel.innerHTML='<div class="product-top"><span dir="auto">'+esc(p.category)+'</span><button class="close-btn" id="closeInspect" aria-label="'+esc(t('Close product'))+'">×</button></div><div class="product-visual" id="productVisual"></div><h2 dir="auto">'+esc(p.name)+'</h2><div class="muted" dir="auto">'+esc([p.brand,t(p.kind)].filter(Boolean).join(' · '))+'</div><div class="price">'+esc(money(p))+'</div>'+row('Availability',t(p.stock?'In stock':'Out of stock'))+row('Product type',t(p.type))+row('Display',t(fixtureTypes[p.fixture]||'Shelf'))+row('Category',p.category)+(p.sku?row('SKU',p.sku):'')+row('Attributes',p.attrs.join(' · ')||'—')+row('Tags',p.tags.join(' · ')||'—')+(p.description?'<p class="description" dir="auto">'+esc(p.description)+'</p>':'')+'<button class="primary" id="addToBag" '+(!canBuy||(!canDirect&&!link)?'disabled':'')+'>'+esc(canBuy?action:t('Unavailable'))+'</button><button class="secondary" id="locateProduct">'+esc(t('Locate on floor map'))+'</button>'+ (link?'<a class="secondary" target="_blank" rel="noopener" href="'+esc(link)+'">'+esc(t('View in WooCommerce'))+'</a>':'');
 const vis=$('productVisual'),url=safeUrl(p.image);
 if(url){const im=new Image();im.alt=p.name;im.src=url;im.onerror=()=>{vis.replaceChildren(productPreview(p))};vis.append(im)}else vis.append(productPreview(p));
 $('closeInspect').onclick=closeInspect;$('addToBag').onclick=()=>canDirect?addToCart(p):openNative(link);$('locateProduct').onclick=()=>{openOverlay('mapOverlay');facetSelection=filterIds.map(()=> '');$('productSearch').value=p.name;applyFilters();if(pos)chooseDestination({x:pos.walkX,z:pos.walkZ,face:pos,product:p,name:p.name+' · '+floorName(pos.floor),floor:pos.floor})};hide('inspectPanel',false);if(pos&&pos.floor===activeFloor)world.setFocus(pos)
}
function closeInspect(){selectedProduct=null;hide('inspectPanel')}
function openNative(url){if(!safeUrl(url))return;if(embedded&&sameOriginUrl(url)){try{window.top.location.assign(url);return}catch{}}window.open(url,'_blank','noopener')}
async function runCart(task,success){
 if(cartBusy)return false;cartBusy=true;cartError='';renderCart();const button=$('addToBag');if(button)button.disabled=true;
 try{await task();if(success)toast(success);return true}catch(e){cartError=t('Cart could not be updated. Retry or open the WooCommerce cart.')+' '+String(e.message||'');toast(cartError);return false}
 finally{cartBusy=false;renderCart();if(button&&button.isConnected&&selectedProduct?.stock&&selectedProduct.purchasable!==false&&selectedProduct.hasPrice!==false)button.disabled=false}
}
function addToCart(p){if(nativeCart){runCart(()=>nativeCart.add(p.id),t('{name} added to your bag',{name:p.name}));return}if(p.source!=='demo'){openNative(p.link);return}cart.set(p.id,{product:p,qty:(cart.get(p.id)?.qty||0)+1});updateCartCount();toast(t('{name} added to your bag',{name:p.name}))}
function updateCartCount(){$('cartCount').textContent=number(nativeCart?(nativeState?.count||0):[...cart.values()].reduce((n,x)=>n+x.qty,0))}
function renderPayments(isDemo){
 const el=$('paymentMethods');el.replaceChildren();let methods=[];
 if(isDemo){$('paymentTitle').textContent=t('Demo payment methods');methods=['Card','Digital wallet','Bank transfer','Cash on delivery'].map(tit=>t(tit));$('paymentDisclaimer').textContent=t('Payment options are illustrative in the demo.')}
 else{$('paymentTitle').textContent=t('Store payment options');const labels=new Map((Array.isArray(metadata.payment_gateways)?metadata.payment_gateways:[]).filter(g=>g&&g.id).map(g=>[String(g.id),String(g.title||g.id)]));methods=nativeState?.paymentMethods?.map(id=>labels.get(id)||id)||[];$('paymentDisclaimer').textContent=t('Final payment options, shipping and taxes are determined at WooCommerce checkout.')}
 if(!methods.length){const p=document.createElement('span');p.textContent=t('Payment methods appear at checkout.');el.append(p)}
 for(const method of methods){const chip=document.createElement('span');chip.textContent=method;chip.dir='auto';el.append(chip)}
}
function renderCart(){
 const el=$('cartItems');el.replaceChildren();const live=!!nativeCart,readOnly=!!storeBase&&!live,items=live?(nativeState?.items||[]):[...cart].map(([key,v])=>({key,...v.product,qty:v.qty})),count=live?(nativeState?.count||0):items.reduce((n,x)=>n+x.qty,0);
 if(!items.length){const p=document.createElement('p');p.className='muted';p.textContent=cartBusy?t('Synchronizing your WooCommerce cart…'):readOnly?t('This connected preview is read-only. Complete purchases on the actual store.'):t('Your bag is empty. Inspect an item on a shelf to add it.');el.append(p)}
 const totals=new Map();
 for(const item of items){const p=item, row=document.createElement('div');row.className='cart-row';totals.set(p.currency,(totals.get(p.currency)||0)+p.price*p.qty);const im=safeUrl(p.image);
 row.innerHTML=(im?'<img alt="" src="'+esc(im)+'">':'')+'<div><strong dir="auto">'+esc(p.name)+'</strong><small dir="auto">'+esc(money(p))+(p.variation||p.brand?' · '+esc(p.variation||p.brand):'')+'</small></div><div class="quantity"><button aria-label="'+esc(t('Remove one'))+'">−</button><span>'+number(p.qty)+'</span><button aria-label="'+esc(t('Add one'))+'">+</button></div>';
 const [minus,plus]=row.querySelectorAll('button'),step=Math.max(1,Number(p.limits?.multiple_of)||1),min=Math.max(1,Number(p.limits?.minimum)||1),max=Number(p.limits?.maximum)||Infinity;minus.disabled=cartBusy||p.limits?.editable===false;plus.disabled=cartBusy||p.limits?.editable===false||p.qty+step>max;
 minus.onclick=()=>live?runCart(()=>nativeCart.setQuantity(p.key,p.qty-step<min?0:p.qty-step)):(p.qty<=1?cart.delete(p.key):cart.get(p.key).qty--,updateCartCount(),renderCart());
 plus.onclick=()=>live?runCart(()=>nativeCart.setQuantity(p.key,p.qty+step)):(cart.get(p.key).qty++,updateCartCount(),renderCart());el.append(row)
 }
 $('cartTotalLabel').textContent=t(live?'Estimated total':'Subtotal');$('cartTotal').textContent=live&&nativeState?money({currency:nativeState.currency,price:nativeState.total}):totals.size?[...totals].map(([currency,price])=>money({currency,price})).join(' + '):money({currency:metadata.currency||'USD',price:0});
 hide('paymentPanel',!count||readOnly);if(count&&!readOnly)renderPayments(!live);hide('cartError',!cartError);$('cartError').textContent=cartError;hide('refreshCartBtn',!live||!cartError);hide('nativeCartBtn',!nativeCartUrl);$('checkoutBtn').disabled=cartBusy||live&&!!count&&!checkoutUrl;
 $('checkoutBtn').textContent=t(live&&count?'Proceed to checkout':!live&&!readOnly&&count?'Checkout preview':'Continue shopping');$('checkoutNote').textContent=t(live?'Checkout is handled securely by WooCommerce.':readOnly?'This connected preview is read-only. Complete purchases on the actual store.':'Demo shopping bag · No payment is taken.');updateCartCount()
}
$('checkoutBtn').onclick=()=>{if(nativeCart&&nativeState?.count&&checkoutUrl){openNative(checkoutUrl);return}if(!storeBase&&cart.size){$('checkoutNote').textContent=t('Demo checkout · no order or payment will be created.');toast(t('Demo checkout · no order or payment will be created.'));return}closeOverlay()};
$('nativeCartBtn').onclick=()=>openNative(nativeCartUrl);$('refreshCartBtn').onclick=()=>nativeCart&&runCart(()=>nativeCart.refresh());
if(cartEndpoint){try{nativeCart=new WooCart(cartEndpoint,{onChange:state=>{nativeState=state;updateCartCount();if(activeOverlay==='cartOverlay')renderCart()}})}catch(e){cartError=e.message}}
function renderIdentity(){const name=metadata.name||t('Virtual store');$('storeName').textContent=name;document.querySelector('.wordmark').setAttribute('aria-label',name+' · '+t('Virtual store'));$('welcomeLabel').textContent=t('Welcome to {name}',{name});document.title=name+' | '+t('Virtual store');const logo=safeUrl(metadata.logo);hide('storeLogo',!logo);hide('storeMark',!!logo);if(logo){$('storeLogo').src=logo;$('storeLogo').onerror=()=>{hide('storeLogo');hide('storeMark',false)}}}
function showNotice(title,msg,retry=false){$('noticeTitle').textContent=title;$('noticeMessage').textContent=msg;hide('catalogNotice',false);hide('noticeRetry',!retry);hide('introCard')}
function replaceCatalog(next,base='',meta={}){
 products=next;storeBase=base;metadata=meta;resolveLocale(meta);plan=planCatalog(products);activeFloor=mapFloor=0;destination=null;closeInspect();world.rebuild(plan.floors[0],metadata);world.setActivity(activityChoice==='on');filtered=products;focused=null;currentZone='';cart.clear();updateCartCount();$('miniFloorName').textContent=floorName(0);renderIdentity();buildFilters();$('catalogMode').textContent=base?t('{n} live products',{n:number(products.length)}):t('Sample catalog');$('storeUrl').value=base;hide('catalogNotice',products.length>0);if(!products.length)showNotice(t('No products available'),t('This store has no public catalog-visible products. Refresh after products are published.'),true);else hide('introCard',false);renderMaps()
}
for(const choice of demoChoices)$('demoScenario').append(new Option(choice.name,choice.id));
if(embedded){hide('connectionFields');hide('demoSettings');$('connectBtn').textContent=t('Refresh catalog');$('settingsTitle').textContent=t('Store settings')}
async function connectCatalog(input,{startup=false}={}){
 if(!input){$('connectStatus').textContent=t('Enter your WordPress store URL.');return}
 loadController?.abort();const controller=loadController=new AbortController();
 $('connectBtn').disabled=true;hide('cancelLoad',false);$('connectStatus').textContent=t('Connecting to the store…');
 if(startup)showNotice(t('Loading live catalog'),t('Fetching published products and store information.'));
 const status=({loaded,total,kind})=>{if(controller.signal.aborted)return;const msg=kind==='products'?t('Loaded {n} products…',{n:number(loaded)+(total!=null?' / '+number(total):'')}):t('Reading category hierarchy…');$('connectStatus').textContent=msg;if(startup)$('noticeMessage').textContent=msg};
 try{
  const result=await fetchWoo(input,{endpoint:embedded?configuredEndpoint:null,signal:controller.signal,onProgress:status});if(controller!==loadController||controller.signal.aborted)return;
  replaceCatalog(result.products,result.base,result.meta);$('connectStatus').textContent=t('Loaded {n} products · {c} categories · {f} floors',{n:number(products.length),c:number(plan.departmentCount),f:number(plan.floors.length)});$('connectBtn').textContent=t('Refresh catalog');closeOverlay();toast(products.length?t('Live catalog loaded · {n} products',{n:number(products.length)}):t('No public products yet'));
 }catch(e){if(controller!==loadController)return;const cancelled=controller.signal.aborted||e.name==='AbortError';const msg=cancelled?t('Catalog loading cancelled.'):(t('Catalog unavailable')+': '+e.message);$('connectStatus').textContent=msg;if(startup||embedded&&!products.length){$('catalogMode').textContent=t('Catalog unavailable');}if(startup||embedded&&!products.length)showNotice(t(cancelled?'Catalog load cancelled':'Catalog unavailable'),msg+' '+t('No sample products have been substituted.'),true);else toast(msg)}
 finally{if(controller===loadController){loadController=null;$('connectBtn').disabled=false;hide('cancelLoad')}}
}
$('connectBtn').onclick=()=>connectCatalog(embedded?configuredStore:$('storeUrl').value.trim(),{startup:embedded&&!products.length});
$('noticeRetry').onclick=()=>connectCatalog(embedded?configuredStore:storeBase||$('storeUrl').value.trim(),{startup:true});
$('cancelLoad').onclick=()=>loadController?.abort();
$('demoBtn').onclick=()=>{if(embedded)return;if(loadController){loadController.abort();loadController=null;$('connectBtn').disabled=false;hide('cancelLoad')}const demo=getDemo($('demoScenario').value);replaceCatalog(demo.products,'',demo.meta);$('connectBtn').textContent=t('Load store catalog');$('connectStatus').textContent='';closeOverlay();toast(t('Sample catalog')+' · '+demo.meta.name)};
$('quality').onchange=e=>{quality=e.target.value;world.setQuality(quality==='low');toast(t(quality==='low'?'Performance graphics enabled':'High quality graphics enabled'))};
function changeLanguage(){
 const x=world.player.x,z=world.player.z,heading=world.heading,yaw=world.yaw,selected=selectedProduct,filter=[...facetSelection],q=$('productSearch').value;
 resolveLocale(metadata);plan=planCatalog(products);world.rebuild(plan.floors[activeFloor],metadata);world.setActivity(activityChoice==='on');world.teleport(x,z);world.heading=heading;world.yaw=yaw;world.robot.rotation.y=heading;world.updateCamera(true);currentZone='';renderIdentity();buildFilters({selection:filter,query:q});$('miniFloorName').textContent=floorName(activeFloor);$('catalogMode').textContent=storeBase?t('{n} live products',{n:number(products.length)}):t('Sample catalog');$('connectBtn').textContent=t(storeBase?'Refresh catalog':'Load store catalog');if(embedded)$('settingsTitle').textContent=t('Store settings');if(selected)inspect(selected);updateDestination();renderCart();renderMaps();if(activeOverlay==='avatarOverlay'){renderAvatarList();showAvatarPreview()}$('handToggle').textContent=t(hands.running?'Disable camera':'Enable camera')
}
$('uiLanguage').value=languageChoice;$('uiDirection').value=directionChoice;$('activity').value=activityChoice;
$('uiLanguage').onchange=e=>{languageChoice=e.target.value;savePref('language',languageChoice);changeLanguage()};$('uiDirection').onchange=e=>{directionChoice=e.target.value;savePref('direction',directionChoice);changeLanguage()};
$('activity').onchange=e=>{activityChoice=e.target.value;savePref('activity',activityChoice);world.setActivity(activityChoice==='on');toast(t(activityChoice==='on'?'Store activity enabled':'Store activity paused'))};
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||!activeOverlay)return;const focusable=[...$(activeOverlay).querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]')].filter(el=>el.offsetParent!==null);if(!focusable.length)return;const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}});
let activeAvatar=getAvatar(pref('avatar',defaultAvatar.id)),pendingAvatar=activeAvatar,avatarFamily=pendingAvatar.category,avatarPreview=null,avatarRotate=false,previewRequest=0;
const familyLabels={humanoid:'Humanoid robots',animal:'Animal robots',fictional:'Licensed characters'};
function renderAvatarList(){
 const q=$('avatarSearch').value.trim().toLowerCase(),family=avatars.filter(a=>a.category===avatarFamily),list=family.filter(a=>!q||(a.name+' '+a.reference+' '+a.shape).toLowerCase().includes(q));$('avatarResults').replaceChildren();
 if(!list.length){const note=document.createElement('p');note.className='avatar-empty';note.textContent=t(avatarFamily==='fictional'?'No licensed fictional models are bundled. Import your own authorized GLB below.':'No matching verified models');$('avatarResults').append(note)}
 for(const a of list){const b=document.createElement('button');b.className='avatar-option'+(pendingAvatar?.id===a.id?' selected':'');b.setAttribute('aria-pressed',String(pendingAvatar?.id===a.id));b.dataset.avatar=a.id;b.innerHTML='<span class="avatar-swatch" style="--paint:'+a.paint+';--dark:'+a.dark+';--accent:'+a.accent+'">'+(a.category==='animal'?'◉':'◈')+'</span><span class="avatar-copy"><strong dir="auto">'+esc(a.name)+'</strong><small dir="auto">'+esc(a.license)+'</small></span>';b.onclick=()=>{pendingAvatar=a;renderAvatarList();showAvatarPreview();$('avatarResults').querySelector('[data-avatar="'+a.id+'"]')?.focus()};$('avatarResults').append(b)}
 $('avatarListCount').textContent=number(list.length)+' / '+number(family.length)+' '+t('verified models');
 document.querySelectorAll('.avatar-tab').forEach(b=>{b.classList.toggle('active',b.dataset.family===avatarFamily);b.setAttribute('aria-pressed',String(b.dataset.family===avatarFamily));b.querySelector('span').textContent=number(avatars.filter(a=>a.category===b.dataset.family).length)})
}
async function showAvatarPreview(){
 const request=++previewRequest,a=pendingAvatar;if(!avatarPreview)avatarPreview=new AvatarPreview($('avatarPreview'));
 $('equipAvatar').disabled=true;$('avatarLoadStatus').textContent='';$('avatarLinks').classList.toggle('hidden',!a);
 $('avatarSelectedName').textContent=a?.name||t('Licensed characters');$('avatarFamily').textContent=t(familyLabels[avatarFamily]);$('avatarReference').textContent=a?t('Source-verified simulation model'):t('Import an authorized model');
 $('avatarStyle').textContent=a?t('Original robot geometry · native-joint gait'):t('Use a self-contained animated GLB file.');
 if(!a){avatarPreview.clear();$('equipAvatar').textContent=t('Use this character');return}
 $('avatarSource').href=a.source;$('avatarLicense').href=new URL('./robots/'+a.asset+'.LICENSE.txt',import.meta.url).href;
 $('equipAvatar').textContent=a.id===activeAvatar.id?t('Currently equipped'):t('Use this character');
 $('avatarLoadStatus').textContent=t('Loading verified robot model…');
 try{const ready=await avatarPreview.select(a);if(!ready||request!==previewRequest)return;$('avatarLoadStatus').textContent='';$('equipAvatar').disabled=a.id===activeAvatar.id}
 catch(e){if(request===previewRequest)$('avatarLoadStatus').textContent=t('Could not load character')+': '+e.message}
}
function openAvatarStudio(){pendingAvatar=activeAvatar.category==='custom'?defaultAvatar:activeAvatar;avatarFamily=pendingAvatar.category;$('avatarSearch').value='';renderAvatarList();showAvatarPreview()}
$('avatarBtn').onclick=$('avatarQuick').onclick=()=>openOverlay('avatarOverlay');
document.querySelectorAll('.avatar-tab').forEach(b=>b.onclick=()=>{avatarFamily=b.dataset.family;$('avatarSearch').value='';pendingAvatar=avatars.find(a=>a.category===avatarFamily)||null;renderAvatarList();showAvatarPreview()});
$('avatarSearch').oninput=renderAvatarList;
$('rotateAvatar').onclick=()=>{avatarRotate=!avatarRotate;$('rotateAvatar').textContent=t(avatarRotate?'Pause rotation':'Rotate');if(!avatarRotate)avatarPreview?.draw(0,0)};
document.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>{if(!avatarPreview)return;avatarPreview.motion=b.dataset.motion;document.querySelectorAll('[data-motion]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))})});
function equip(a,persist=true){if(!a||!realAvatarReady(a))return;world.setAvatar(a);activeAvatar=a;$('avatarName').textContent=a.name;if(persist)savePref('avatar',a.id);closeOverlay();toast(t('Character equipped')+' · '+a.name)}
$('equipAvatar').onclick=()=>equip(pendingAvatar);
$('customAvatarFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;const status=$('customAvatarStatus');if(world.renderer.software){status.textContent=t('Custom models require WebGL 2.');return}status.textContent=t('Loading character…');try{const a=await loadLicensedAvatar(file);equip(a,false);status.textContent=t('Licensed character loaded for this session.')}catch(error){status.textContent=t('Could not load character')+': '+error.message}finally{e.target.value=''}};
const hands=new HandControls($('handVideo'),msg=>{const translated=t(msg);if($('handStatus').textContent!==translated)$('handStatus').textContent=translated;if($('handMonitorStatus').textContent!==translated)$('handMonitorStatus').textContent=translated});
$('swapHands').checked=pref('swapHands','false')==='true';hands.swap=$('swapHands').checked;$('swapHands').onchange=e=>{hands.swap=e.target.checked;hands.mapper.reset();savePref('swapHands',String(hands.swap))};
function stopHands(){hands.stop();$('handToggle').textContent=t('Enable camera');hide('handMonitor')}
$('handToggle').onclick=async()=>{if(hands.running||hands.starting){stopHands();return}$('handToggle').textContent=t('Cancel camera');try{await hands.start();if(!hands.running)return;$('handToggle').textContent=t('Disable camera');hide('handMonitor',false);closeOverlay()}catch(e){$('handStatus').textContent=t('Camera unavailable')+': '+e.message;$('handToggle').textContent=t('Enable camera');hide('handMonitor')}};
$('stopHand').onclick=stopHands;$('inputBtn').onclick=()=>openOverlay('inputOverlay');window.addEventListener('pagehide',()=>hands.stop());document.addEventListener('visibilitychange',()=>{if(document.hidden){stopHands();keys.clear();world?.stopMovement()}});
const padSettings={moveX:0,moveY:1,lookX:2,lookY:3,dead:.18};let lastPadButtons={},padId='',padCheck=0;
for(const [id,key] of [['axisMoveX','moveX'],['axisMoveY','moveY'],['axisLookX','lookX'],['axisLookY','lookY']]){const s=$(id);for(let i=0;i<12;i++)s.add(new Option(t('Axis')+' '+number(i+1),String(i)));s.add(new Option(t('Disabled'),'-1'));padSettings[key]=Number(pref(key,String(padSettings[key])));s.value=String(padSettings[key]);s.onchange=e=>{padSettings[key]=Number(e.target.value);savePref(key,e.target.value)}}$('padDead').value=pref('padDead','.18');padSettings.dead=Number($('padDead').value);$('padDead').oninput=e=>{padSettings.dead=Number(e.target.value);savePref('padDead',e.target.value)};
function interact(){const service=world.nearestService();if(focused)inspect(focused.product);else if(service==='checkout')openOverlay('cartOverlay');else if(service==='information')openOverlay('mapOverlay');else toast(t('Walk closer to a product to inspect it'))}
function padInput(now){let pad;try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}catch{}const currentId=pad?.id||'';if(padId!==currentId||now-padCheck>1000){padCheck=now;padId=currentId;const text=pad?pad.id+' · '+t('Connected'):t('Connect a controller and press any button.');$('padStatus').textContent=text;$('padHud').textContent=pad?t('Gamepad connected'):''}if(!pad){lastPadButtons={};return {}}
 const state=readPad(pad,padSettings),pressed=k=>state.buttons[k]&&!lastPadButtons[k];lastPadButtons={...state.buttons};
 if(pressed('back')){if(activeOverlay)closeOverlay();else closeInspect();return {}}
 if(activeOverlay){const focusable=[...$(activeOverlay).querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]')].filter(el=>el.offsetParent!==null);const active=document.activeElement;
 if(pressed('up')||pressed('down')||pressed('left')||pressed('right')){const d=pressed('up')||pressed('left')?-1:1;const i=focusable.indexOf(active);focusable[(Math.max(0,i)+d+focusable.length)%focusable.length]?.focus()}
 if(pressed('inspect')&&active?.tagName==='BUTTON')active.click();return {}}
 if(pressed('map'))openOverlay('mapOverlay');else if(pressed('bag'))openOverlay('cartOverlay');else if(pressed('avatar'))openOverlay('avatarOverlay');else if(pressed('camera'))cycleCamera();else if(pressed('inspect'))interact();
 return activeOverlay?{}:state
}
const keyFromEvent=e=>/^Key[A-Z]$/.test(e.code)?e.code.slice(3).toLowerCase():e.key.toLowerCase();
function inputKey(e){return ['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName)&&['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)}
window.addEventListener('keydown',e=>{
 const k=keyFromEvent(e);if(k==='escape'){if(activeOverlay)closeOverlay();else if(selectedProduct)closeInspect();else dismiss();return}
 if(inputKey(e))return;
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift','m','e','c','v','k'].includes(k))e.preventDefault();
 if(e.repeat&&['m','e','c','v','k'].includes(k))return;
 if(k==='m'){if(activeOverlay==='mapOverlay')closeOverlay();else openOverlay('mapOverlay');return}
 if(k==='c'){if(activeOverlay==='cartOverlay')closeOverlay();else openOverlay('cartOverlay');return}
 if(k==='k'){if(activeOverlay==='avatarOverlay')closeOverlay();else openOverlay('avatarOverlay');return}
 if(activeOverlay)return;
 if(k==='e'){interact();return}
 if(k==='v'){cycleCamera();return}
 keys.add(k);if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))dismiss();
});
window.addEventListener('keyup',e=>keys.delete(keyFromEvent(e)));window.addEventListener('blur',()=>keys.clear());window.addEventListener('focus',()=>{if(nativeCart&&!cartBusy)runCart(()=>nativeCart.refresh())});
document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.move);b.classList.add('active');dismiss()});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{keys.delete(b.dataset.move);b.classList.remove('active')})});
$('mobileRun').onclick=()=>{runningToggle=!runningToggle;$('mobileRun').classList.toggle('active',runningToggle)};$('mobileInspect').onclick=()=>focused?inspect(focused.product):world.nearestService()==='checkout'?openOverlay('cartOverlay'):world.nearestService()==='information'?openOverlay('mapOverlay'):toast(t('Walk closer to a product'));
function bindWorld(){
 const canvas=world.renderer.domElement;let drag=null;
 canvas.addEventListener('pointerdown',e=>{if(activeOverlay)return;drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,dragged:false};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(drag){if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.dragged=true;if(drag.dragged){world.drag(e.clientX-drag.x,e.clientY-drag.y);dismiss()}drag.x=e.clientX;drag.y=e.clientY}else{canvas.style.cursor='grab'}});
 canvas.addEventListener('pointerup',e=>{if(!drag)return;if(!drag.dragged&&e.button===0){const p=world.pick(e.clientX,e.clientY);if(p)inspect(p)}drag=null});
 canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();world.zoom(e.deltaY)},{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
}
let last=performance.now(),lastHUD=0,currentZone='';
function frame(now){
 requestAnimationFrame(frame);let dt=Math.min((now-last)/1000,.2);last=now;
 if(document.hidden)return;
 let dx=0,dz=0,run=keys.has('shift')||runningToggle;const pad=padInput(now),gesture=hands.update(now,!!activeOverlay);
 if(!activeOverlay){dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);dz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
 if(!dx&&!dz){if(Math.hypot(pad.x||0,pad.z||0)>.01){dx=pad.x;dz=pad.z;run||=pad.run}else{dx=gesture.x||0;dz=gesture.z||0;run||=gesture.run}}
 const yaw=pad.yaw||gesture.yaw||0,pitch=pad.pitch||gesture.pitch||0;if(yaw||pitch)world.drag(yaw*dt*260,pitch*dt*122);if(dx||dz)dismiss();
 }else world.stopMovement();
 const moving=world.move(dx,dz,run,dt);
 if(activeOverlay==='avatarOverlay'&&avatarPreview&&now-avatarPreview.last>45){avatarPreview.last=now;if(avatarRotate)avatarPreview.angle+=dt*.75;avatarPreview.draw(dt,now/1000)}
  if(moving&&selectedProduct){const position=world.productMap.get(selectedProduct.id);if(!position||Math.hypot(world.player.x-position.walkX,world.player.z-position.walkZ)>5.5)closeInspect()}
 if(now-lastHUD>170){
  lastHUD=now;focused=world.nearestProduct();world.setFocus(selectedProduct?world.productMap.get(selectedProduct.id):focused);const service=world.nearestService();hide('interaction',(!focused&&!service)||!!selectedProduct||!!activeOverlay);if(focused)$('interactionText').textContent=t('Inspect {name}',{name:focused.product.name});else if(service)$('interactionText').textContent=t(service==='checkout'?'Checkout':'Store map');
  $('playerState').textContent=t(moving?(run?'Running':'Walking'):'Ready to explore');
  let zone=world.layout.zones.find(v=>Math.abs(v.x-world.player.x)<v.width/2+.5&&Math.abs(v.z-world.player.z)<v.depth/2);
  const location=zone?zone.name:world.player.z>world.layout.entrance.z-6?t('Entrance'):t('Central concourse');const key=activeFloor+':'+location;if(currentZone!==key){currentZone=key;$('locationName').textContent=location;$('locationSub').textContent=floorName(activeFloor)+' · '+(zone?zone.category:t('Central concourse'))}
  renderMaps()
 }
 if(!activeOverlay)world.render()
}
try{
 await prepareRealAvatar(defaultAvatar);if(activeAvatar!==defaultAvatar){try{await prepareRealAvatar(activeAvatar)}catch{activeAvatar=defaultAvatar;pendingAvatar=defaultAvatar}}
 world=new StoreWorld($('world'),plan.floors[0],metadata);world.setAvatar(activeAvatar);$('avatarName').textContent=activeAvatar.name;world.setActivity(activityChoice==='on');bindWorld();renderIdentity();buildFilters();updateCartCount();world.render();hide('loading');requestAnimationFrame(frame);
 $('catalogMode').textContent=t(embedded?'Connecting catalog':'Sample catalog');
 if(embedded)connectCatalog(configuredStore,{startup:true});if(nativeCart)runCart(()=>nativeCart.refresh());
}catch(error){console.error(error);hide('loading');hide('errorScreen',false);$('errorScreen').querySelector('p').textContent=t('Unable to start the 3D store')+': '+error.message}
