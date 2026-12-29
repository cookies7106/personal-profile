import type { Contact, Env, Profile, PublicNetworkService, Settings, SiteStats, StoredServiceIcon } from './types';
import { getAvatar,getContacts,getProfile,getPublicServices,getServiceIcon,getSettings,getSiteStats,writeJson } from './storage/kv';
import { createSession,destroySession,getSession,cookie,randomToken } from './auth/session';
const json=(data:unknown,status=200,headers:HeadersInit={})=>Response.json({ok:status<400,data:status<400?data:undefined,error:status>=400?data:undefined},{status,headers});
const fail=(message:string,status=400)=>json(message,status);
const validString=(x:unknown,max:number):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const validUrl=(x:string)=>{try{const u=new URL(x);return ['http:','https:','mailto:'].includes(u.protocol)}catch{return false}};
async function body(req:Request){try{return await req.json() as Record<string,unknown>}catch{return null}}
const defaultFavicon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="20" fill="#565992"/><circle cx="32" cy="32" r="18" fill="#fff"/><circle cx="32" cy="32" r="8" fill="#565992"/></svg>';
function circularFavicon(avatar:{type:string;data:string}){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="avatar-circle" clipPathUnits="userSpaceOnUse"><circle cx="32" cy="32" r="32"/></clipPath></defs><image x="0" y="0" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar-circle)" href="data:${avatar.type};base64,${avatar.data}"/></svg>`}
function avatarBytes(data:string){return Uint8Array.from(atob(data),c=>c.charCodeAt(0))}
function bytesToBase64(bytes:Uint8Array){let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary)}
function serviceIconBytes(icon:StoredServiceIcon){return Uint8Array.from(atob(icon.data),c=>c.charCodeAt(0))}
function sanitizeServiceSvg(bytes:Uint8Array):string|null{
 let source:string;try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim()}catch{return null}
 if(!/^<svg(?:\s|>)/i.test(source)||/<!(?:DOCTYPE|ENTITY)|<\?|&|<\s*(?:script|foreignObject|iframe|object|embed|use|animate|set)\b|\bon[a-z]+\s*=|\bstyle\s*=|url\s*\(|javascript\s*:/i.test(source))return null;
 const allowedTags=new Set(['svg','g','path','rect','circle','ellipse','line','polyline','polygon','defs','lineargradient','radialgradient','stop','clippath','mask']);
 const allowedAttributes=new Set(['xmlns','viewbox','width','height','x','y','cx','cy','r','rx','ry','d','points','fill','fill-rule','stroke','stroke-width','stroke-linecap','stroke-linejoin','transform','opacity','fill-opacity','stroke-opacity','offset','stop-color','stop-opacity','gradientunits','gradienttransform','id','clippathunits','maskunits']);
 const tags=/<\/?([a-z][\w:-]*)([^<>]*?)>/gi;const stack:string[]=[];let cursor=0,rootCount=0;
 for(const match of source.matchAll(tags)){
  const index=match.index??0;if(source.slice(cursor,index).trim())return null;cursor=index+match[0].length;
  const closing=match[0].startsWith('</'),name=match[1].toLowerCase();if(!allowedTags.has(name))return null;
  let rest=match[2];
  if(closing){if(rest.trim()||stack.pop()!==name)return null;continue}
  const selfClosing=/\/\s*$/.test(rest);if(selfClosing)rest=rest.replace(/\/\s*$/,'');
  if(name==='svg'){rootCount++;if(rootCount!==1||stack.length!==0)return null}
  let position=0;
  while(position<rest.length){if(/^\s*$/.test(rest.slice(position)))break;const attr=/^\s*([a-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(rest.slice(position));if(!attr)return null;const key=attr[1].toLowerCase(),value=attr[2]??attr[3]??'';if(!allowedAttributes.has(key)||/[<>]|javascript\s*:|url\s*\(|https?:\/\//i.test(value)&&key!=='xmlns')return null;if(key==='xmlns'&&value!=='http://www.w3.org/2000/svg')return null;position+=attr[0].length}
  if(name==='svg'&&!/\bxmlns\s*=\s*(["'])http:\/\/www\.w3\.org\/2000\/svg\1/i.test(rest))return null;
  if(!selfClosing)stack.push(name);
 }
 if(source.slice(cursor).trim()||stack.length||rootCount!==1)return null;
 return source;
}
function validServiceUrl(value:string){try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password}catch{return false}}
function validLaunchDate(value:unknown):value is string{if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(`${value}T00:00:00.000Z`);return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value}
function hasVisitCookie(request:Request){return (request.headers.get('Cookie')??'').split(';').some(part=>part.trim()==='pp_visit=1')}
function eligibleHomepageNavigation(request:Request,url:URL){const agent=(request.headers.get('User-Agent')??'').toLowerCase();const automated=/headlesschrome|playwright|puppeteer|selenium|webdriver|cypress|bot|crawler|spider|uptime|health.?check/.test(agent);return !automated&&request.method==='GET'&&url.protocol==='https:'&&url.pathname==='/'&&url.hostname==='nekocookies.com'&&(request.headers.get('Accept')??'').includes('text/html')&&request.headers.get('Sec-Fetch-Mode')==='navigate'&&request.headers.get('Sec-Fetch-Dest')==='document'&&!hasVisitCookie(request)}
async function countHomepageVisit(kv:KVNamespace){const stats=await getSiteStats(kv);const next:SiteStats={visitCount:stats.visitCount+1};await writeJson(kv,'site-stats',next)}
function isImage(bytes:Uint8Array,type:string){const hex=(n:number)=>bytes[n]?.toString(16).padStart(2,'0');if(type==='image/png')return [0,1,2,3,4,5,6,7].map(hex).join('')==='89504e470d0a1a0a';if(type==='image/jpeg')return hex(0)==='ff'&&hex(1)==='d8'&&hex(2)==='ff';if(type==='image/gif')return String.fromCharCode(...bytes.slice(0,6)).match(/^GIF8[79]a$/);if(type==='image/webp')return String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';return false}
async function handle(req:Request,env:Env){const u=new URL(req.url),p=u.pathname,m=req.method;const cors=new Headers({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
 if(p==='/api/profile'&&m==='GET'){const profile=await getProfile(env.PROFILE_KV);return json({name:profile.name},200,cors)}
 if(p==='/api/contacts'&&m==='GET')return json((await getContacts(env.PROFILE_KV)).filter(x=>x.enabled).sort((a,b)=>a.order-b.order),200,cors);
 if(p==='/api/settings'&&m==='GET')return json(await getSettings(env.PROFILE_KV),200,cors);
 if(p==='/api/stats'&&m==='GET')return json(await getSiteStats(env.PROFILE_KV),200,{...Object.fromEntries(cors),'Cache-Control':'public, max-age=60'});
 if(p==='/api/services'&&m==='GET')return json((await getPublicServices(env.PROFILE_KV)).sort((a,b)=>a.order-b.order),200,cors);
 const serviceIconMatch=p.match(/^\/api\/(?:admin\/)?services\/([A-Za-z0-9_-]{1,64})\/icon$/);
 if(serviceIconMatch&&p.startsWith('/api/services/')&&m==='GET'){
  try{const icon=await getServiceIcon(env.PROFILE_KV,serviceIconMatch[1]);if(!icon)return new Response(null,{status:404,headers:cors});cors.set('Content-Type',icon.type);cors.set('Cache-Control','no-store');return new Response(serviceIconBytes(icon),{headers:cors})}catch{return fail('Service icon data is invalid',500)}
 }
 if((p==='/api/avatar'||p==='/api/favicon')&&m==='GET'){
  try{
   const avatar=await getAvatar(env.PROFILE_KV);
   if(!avatar&&p==='/api/avatar')return new Response(null,{status:404,headers:cors});
   if(!avatar){cors.set('Content-Type','image/svg+xml; charset=utf-8');cors.set('Cache-Control','no-store');return new Response(defaultFavicon,{headers:cors})}
   if(p==='/api/favicon'){cors.set('Content-Type','image/svg+xml; charset=utf-8');cors.set('Cache-Control','no-store');cors.set('ETag',`"favicon-${avatar.data.length}-${avatar.type}"`);return new Response(circularFavicon(avatar),{headers:cors})}
   cors.set('Content-Type',avatar.type);cors.set('Cache-Control','no-store');cors.set('ETag',`"${avatar.data.length}-${avatar.type}"`);
   return new Response(avatarBytes(avatar.data),{headers:cors});
  }catch{if(p==='/api/favicon'){cors.set('Content-Type','image/svg+xml; charset=utf-8');cors.set('Cache-Control','no-store');return new Response(defaultFavicon,{headers:cors})}return fail('头像数据无法读取',500)}
 }
 if(p==='/api/admin/login'&&m==='POST'){const ip=(req.headers.get('CF-Connecting-IP')??'unknown').slice(0,128),rate=await env.LOGIN_LIMITER.limit({key:ip});if(!rate.success)return fail('尝试次数过多，请稍后再试',429);const v=await body(req);if(!env.ADMIN_PASSWORD||!v||typeof v.password!=='string'||v.password.length>1024)return fail('密码错误',401);const [a,b]=await Promise.all([crypto.subtle.digest('SHA-256',new TextEncoder().encode(v.password)),crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.ADMIN_PASSWORD))]);const x=new Uint8Array(a),y=new Uint8Array(b);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];if(diff){return fail('密码错误',401)}const s=await createSession(env);return json({csrf:s.csrf},200,{...Object.fromEntries(cors), 'Set-Cookie':cookie('pp_session',s.id,u.protocol==='https:',43200)})}
 const session=await getSession(req,env);
 if(p==='/api/admin/logout'&&m==='POST'){if(session)await destroySession(session.id,env);return json(null,200,{...Object.fromEntries(cors),'Set-Cookie':cookie('pp_session','',u.protocol==='https:',0)})}
 if(!p.startsWith('/api/admin/')){
  const response=await env.ASSETS.fetch(req);
  if(eligibleHomepageNavigation(req,u)&&response.ok){
   try{await countHomepageVisit(env.PROFILE_KV);const headers=new Headers(response.headers);headers.append('Set-Cookie','pp_visit=1; Path=/; HttpOnly; Secure; SameSite=Lax');return new Response(response.body,{status:response.status,statusText:response.statusText,headers})}catch{/* Stats must never prevent the public page from loading. */}
  }
  return response;
 }
 if(!session)return fail('请先登录',401);
 if(p==='/api/admin/session'&&m==='GET')return json({csrf:session.data.csrf},200,cors);
 if(m!=='GET'&&req.headers.get('X-CSRF-Token')!==session.data.csrf)return fail('CSRF 验证失败',403);
 if(p==='/api/admin/profile'&&m==='GET')return json(await getProfile(env.PROFILE_KV),200,cors);
 if(p==='/api/admin/profile'&&m==='PUT'){const v=await body(req);if(!v||!validString(v.name,80)||typeof v.bio!=='string'||v.bio.length>300)return fail('姓名或简介格式不正确');const profile:Profile={name:v.name.trim(),bio:v.bio.trim()};await writeJson(env.PROFILE_KV,'profile',profile);return json(profile,200,cors)}
 if(p==='/api/admin/contacts'&&m==='GET')return json(await getContacts(env.PROFILE_KV),200,cors);
 if(p==='/api/admin/contacts'&&m==='PUT'){const v=await body(req);if(!v||!Array.isArray(v.contacts)||v.contacts.length>30)return fail('联系方式数据不正确');const ids=new Set<string>(),contacts:Contact[]=[];for(const c of v.contacts){if(!c||!validString(c.id,64)||ids.has(c.id)||!validString(c.name,80)||!validString(c.icon,32)||!validString(c.url,2048)||!validUrl(c.url)||!Number.isFinite(c.order)||typeof c.enabled!=='boolean')return fail('联系方式数据不正确');ids.add(c.id);contacts.push({id:c.id,name:c.name.trim(),icon:c.icon,url:c.url,order:c.order,enabled:c.enabled})}contacts.sort((a,b)=>a.order-b.order);await writeJson(env.PROFILE_KV,'contacts',contacts);return json(contacts,200,cors)}
 if(p==='/api/admin/settings'&&m==='PUT'){const v=await body(req);if(!v||!validString(v.title,100)||!validString(v.description,300)||!validString(v.displayName,80)||!['system','light','dark'].includes(String(v.defaultTheme))||(v.showAboutWebsite!==undefined&&typeof v.showAboutWebsite!=='boolean')||(v.launchDate!==undefined&&v.launchDate!==null&&!validLaunchDate(v.launchDate)))return fail('网站设置格式不正确');const previous=await getSettings(env.PROFILE_KV);const s:Settings={title:v.title.trim(),description:v.description.trim(),displayName:v.displayName.trim(),defaultTheme:v.defaultTheme as Settings['defaultTheme'],showAboutWebsite:typeof v.showAboutWebsite==='boolean'?v.showAboutWebsite:previous.showAboutWebsite,launchDate:v.launchDate===undefined?previous.launchDate:v.launchDate as string|null};await writeJson(env.PROFILE_KV,'settings',s);return json(s,200,cors)}
 if(p==='/api/admin/services'&&m==='GET')return json((await getPublicServices(env.PROFILE_KV)).sort((a,b)=>a.order-b.order),200,cors);
 if(p==='/api/admin/services'&&m==='PUT'){
  const v=await body(req);if(!v||!Array.isArray(v.services)||v.services.length>30)return fail('公共网络服务数据不正确');
  const ids=new Set<string>(),services:PublicNetworkService[]=[];
  for(const item of v.services){
   if(!item||!validString(item.id,64)||!/^[A-Za-z0-9_-]+$/.test(item.id)||ids.has(item.id)||!validString(item.name,100)||typeof item.description!=='string'||item.description.length>500||!Number.isFinite(item.order))return fail('公共网络服务数据不正确');
   const iconPath=`/api/services/${item.id}/icon`,iconIsValid=item.icon===null||item.icon===iconPath||typeof item.icon==='string'&&item.icon.startsWith(`${iconPath}?v=`)&&/^\d+$/.test(item.icon.slice(iconPath.length+3));
   if(!iconIsValid)return fail('公共网络服务数据不正确');
   if(item.url!==null&&(typeof item.url!=='string'||item.url.length>2048||!validServiceUrl(item.url)))return fail('服务地址必须使用 HTTP 或 HTTPS');
   ids.add(item.id);services.push({id:item.id,name:item.name.trim(),description:item.description.trim(),icon:item.icon,url:typeof item.url==='string'&&item.url.trim()?item.url.trim():null,order:item.order});
  }
  const previous=await getPublicServices(env.PROFILE_KV);await writeJson(env.PROFILE_KV,'public-services',services.sort((a,b)=>a.order-b.order));
  for(const old of previous)if(!ids.has(old.id)||!services.some(item=>item.id===old.id&&item.icon!==null))await env.PROFILE_KV.delete(`public-service-icon:${old.id}`);
  return json(services.sort((a,b)=>a.order-b.order),200,cors);
 }
 if(serviceIconMatch&&p.startsWith('/api/admin/')&&m==='POST'){
  const id=serviceIconMatch[1],services=await getPublicServices(env.PROFILE_KV),service=services.find(item=>item.id===id);if(!service)return fail('找不到公共网络服务',404);
  const type=(req.headers.get('Content-Type')??'').split(';')[0].trim().toLowerCase(),reader=req.body?.getReader();if(!reader)return fail('服务图标文件为空');
  const chunks:Uint8Array[]=[];let total=0;while(true){const part=await reader.read();if(part.done)break;total+=part.value.byteLength;if(total>256*1024){await reader.cancel();return fail('服务图标不能超过 256 KiB',413)}chunks.push(part.value)}
  let bytes=new Uint8Array(total),offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}if(!bytes.length)return fail('服务图标文件为空');
  if(type==='image/svg+xml'){const sanitized=sanitizeServiceSvg(bytes);if(!sanitized)return fail('SVG 图标包含不安全内容或格式无效',415);bytes=new TextEncoder().encode(sanitized)}
  else if(type==='image/png'){if(bytes.length<8||bytes.slice(0,8).some((byte,index)=>byte!==[137,80,78,71,13,10,26,10][index]))return fail('服务图标文件格式无效',415)}
  else if(type==='image/jpeg'){if(bytes[0]!==0xff||bytes[1]!==0xd8||bytes[2]!==0xff)return fail('服务图标文件格式无效',415)}
  else if(type==='image/webp'){if(String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')return fail('服务图标文件格式无效',415)}
  else return fail('仅支持 PNG、JPEG、WebP 或安全 SVG 图标',415);
  const storedType=type as StoredServiceIcon['type'];await env.PROFILE_KV.put(`public-service-icon:${id}`,JSON.stringify({type:storedType,data:bytesToBase64(bytes)}));service.icon=`/api/services/${id}/icon?v=${Date.now()}`;await writeJson(env.PROFILE_KV,'public-services',services);return json(service,200,cors);
 }
 if(serviceIconMatch&&p.startsWith('/api/admin/')&&m==='DELETE'){
  const id=serviceIconMatch[1],services=await getPublicServices(env.PROFILE_KV),service=services.find(item=>item.id===id);if(!service)return fail('找不到公共网络服务',404);await env.PROFILE_KV.delete(`public-service-icon:${id}`);service.icon=null;await writeJson(env.PROFILE_KV,'public-services',services);return json(service,200,cors);
 }
 if(p==='/api/admin/avatar'&&m==='POST'){const type=req.headers.get('Content-Type')??'',len=Number(req.headers.get('Content-Length')??0);if(len>2*1024*1024)return fail('头像不能超过 2 MiB',413);const reader=req.body?.getReader();if(!reader)return fail('头像文件为空');const chunks:Uint8Array[]=[];let total=0;while(true){const part=await reader.read();if(part.done)break;total+=part.value.byteLength;if(total>2*1024*1024){await reader.cancel();return fail('头像不能超过 2 MiB',413)}chunks.push(part.value)}const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}if(!isImage(bytes,type))return fail('仅支持真实 PNG、JPEG、WebP 或 GIF 图片',415);let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));await env.PROFILE_KV.put('avatar',JSON.stringify({type,data:btoa(binary)}));return json({url:`/api/avatar?v=${randomToken()}`},200,cors)}
 if(p==='/api/admin/avatar'&&m==='DELETE'){await env.PROFILE_KV.delete('avatar');return json(null,200,cors)}
 return fail('未找到接口',404)
}
export default {async fetch(request:Request,env:Env){try{return await handle(request,env)}catch{ return json('服务器暂时无法处理请求',500,{'Cache-Control':'no-store'})}}};
