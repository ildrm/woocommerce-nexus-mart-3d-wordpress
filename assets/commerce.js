// Use the WooCommerce Store API with its cookie-backed session. Never send
// gateway credentials, card data, or cross-origin cart mutations from the game.
export function sameOriginUrl(value,origin=globalThis.location?.origin){try{const u=new URL(value);return u.origin===origin&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}}
export function cartRoute(base,action=''){
 const u=new URL(base);if(action){if(u.searchParams.has('rest_route'))u.searchParams.set('rest_route',u.searchParams.get('rest_route').replace(/\/$/,'')+'/'+action);else u.pathname=u.pathname.replace(/\/$/,'')+'/'+action}return u;
}
export function cartMoney(value,minor=2){minor=Math.max(0,Math.min(8,Number(minor)||0));return (Number(value)||0)/10**minor}
export function normalizeCart(response){
 if(!response||!Array.isArray(response.items)||!response.totals)throw Error('WooCommerce returned an invalid cart.');
 const items=response.items.map(i=>({key:String(i.key),id:String(i.id),name:String(i.name??''),qty:Number(i.quantity)||0,currency:i.prices?.currency_code||response.totals.currency_code||'USD',price:cartMoney(i.prices?.price,i.prices?.currency_minor_unit),image:i.images?.[0]?.thumbnail||i.images?.[0]?.src,variation:Array.isArray(i.variation)?i.variation.map(v=>v.attribute+': '+v.value).join(' · '):'',link:i.permalink,limits:i.quantity_limits||{}}));
 return {items,count:Number(response.items_count)||items.reduce((a,i)=>a+i.qty,0),total:cartMoney(response.totals.total_price,response.totals.currency_minor_unit),subtotal:cartMoney(response.totals.total_items,response.totals.currency_minor_unit),currency:response.totals.currency_code||'USD',paymentMethods:Array.isArray(response.payment_methods)?response.payment_methods.map(String):null};
}
export class WooCart{
 constructor(endpoint,{fetcher=globalThis.fetch.bind(globalThis),origin=globalThis.location?.origin,onChange=()=>{}}={}){
  this.endpoint=sameOriginUrl(endpoint,origin);if(!this.endpoint)throw Error('Cart API must be on the same origin.');const u=new URL(this.endpoint),route=u.searchParams.get('rest_route')||u.pathname;if(!/\/wc\/store\/v1\/cart\/?$/.test(route))throw Error('The WooCommerce Store API cart URL is invalid.');this.fetcher=fetcher;this.onChange=onChange;this.nonce=null;this.state=null;this.queue=Promise.resolve()
 }
 async request(action='',body=null,retry=true){
  if(body&&!this.nonce)await this.request();
  const headers={Accept:'application/json'};if(body){if(!this.nonce)throw Error('WooCommerce did not supply a security nonce.');headers.Nonce=this.nonce;headers['Content-Type']='application/json'}
  let res=await this.fetcher(cartRoute(this.endpoint,action),{method:body?'POST':'GET',headers,credentials:'same-origin',cache:'no-store',...(body?{body:JSON.stringify(body)}:{})});
  const nonce=res.headers.get('Nonce');if(nonce)this.nonce=nonce;
  const data=await res.json().catch(()=>({}));
  if(!res.ok){
   if(body&&retry&&/nonce/i.test(data.code||'')&&(res.status===401||res.status===403)){this.nonce=null;await this.request();return this.request(action,body,false)}
   if(data.data?.cart){this.state=normalizeCart(data.data.cart);this.onChange(this.state)}
   throw Error(typeof data.message==='string'?data.message:'WooCommerce cart request failed ('+res.status+').')
  }
  this.state=normalizeCart(data);this.onChange(this.state);return this.state
 }
 execute(action='',body=null){const task=this.queue.then(()=>this.request(action,body));this.queue=task.catch(()=>{});return task}
 refresh(){return this.execute()}
 add(id,quantity=1){const n=Number(id);if(!Number.isInteger(n)||n<1)throw Error('Invalid WooCommerce product.');return this.execute('add-item',{id:n,quantity})}
 setQuantity(key,qty){return qty<=0?this.execute('remove-item',{key}):this.execute('update-item',{key,quantity:qty})}
}
