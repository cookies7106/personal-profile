import type { Contact, Env, Profile, Settings } from './types';
import { getAvatar,getContacts,getProfile,getSettings,writeJson } from './storage/kv';
import { createSession,destroySession,getSession,cookie,randomToken } from './auth/session';
const json=(data:unknown,status=200,headers:HeadersInit={})=>Response.json({ok:status<400,data:status<400?data:undefined,error:status>=400?data:undefined},{status,headers});
const fail=(message:string,status=400)=>json(message,status);
const validString=(x:unknown,max:number):x is string=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const validUrl=(x:string)=>{try{const u=new URL(x);return ['http:','https:','mailto:'].includes(u.protocol)}catch{return false}};
async function body(req:Request){try{return await req.json() as Record<string,unknown>}catch{return null}}
const defaultFavicon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="20" fill="#565992"/><circle cx="32" cy="32" r="18" fill="#fff"/><circle cx="32" cy="32" r="8" fill="#565992"/></svg>';
function circularFavicon(avatar:{type:string;data:string}){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="avatar-circle" clipPathUnits="userSpaceOnUse"><circle cx="32" cy="32" r="32"/></clipPath></defs><image x="0" y="0" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar-circle)" href="data:${avatar.type};base64,${avatar.data}"/></svg>`}
function avatarBytes(data:string){return Uint8Array.from(atob(data),c=>c.charCodeAt(0))}
function isImage(bytes:Uint8Array,type:string){const hex=(n:number)=>bytes[n]?.toString(16).padStart(2,'0');if(type==='image/png')return [0,1,2,3,4,5,6,7].map(hex).join('')==='89504e470d0a1a0a';if(type==='image/jpeg')return hex(0)==='ff'&&hex(1)==='d8'&&hex(2)==='ff';if(type==='image/gif')return String.fromCharCode(...bytes.slice(0,6)).match(/^GIF8[79]a$/);if(type==='image/webp')return String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';return false}
async function handle(req:Request,env:Env){const u=new URL(req.url),p=u.pathname,m=req.method;const cors=new Headers({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
 if(p==='/api/profile'&&m==='GET'){const profile=await getProfile(env.PROFILE_KV);return json({name:profile.name},200,cors)}
 if(p==='/api/contacts'&&m==='GET')return json((await getContacts(env.PROFILE_KV)).filter(x=>x.enabled).sort((a,b)=>a.order-b.order),200,cors);
 if(p==='/api/settings'&&m==='GET')return json(await getSettings(env.PROFILE_KV),200,cors);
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
 if(!p.startsWith('/api/admin/'))return env.ASSETS.fetch(req);
 if(!session)return fail('请先登录',401);
 if(p==='/api/admin/session'&&m==='GET')return json({csrf:session.data.csrf},200,cors);
 if(m!=='GET'&&req.headers.get('X-CSRF-Token')!==session.data.csrf)return fail('CSRF 验证失败',403);
 if(p==='/api/admin/profile'&&m==='GET')return json(await getProfile(env.PROFILE_KV),200,cors);
 if(p==='/api/admin/profile'&&m==='PUT'){const v=await body(req);if(!v||!validString(v.name,80)||typeof v.bio!=='string'||v.bio.length>300)return fail('姓名或简介格式不正确');const profile:Profile={name:v.name.trim(),bio:v.bio.trim()};await writeJson(env.PROFILE_KV,'profile',profile);return json(profile,200,cors)}
 if(p==='/api/admin/contacts'&&m==='GET')return json(await getContacts(env.PROFILE_KV),200,cors);
 if(p==='/api/admin/contacts'&&m==='PUT'){const v=await body(req);if(!v||!Array.isArray(v.contacts)||v.contacts.length>30)return fail('联系方式数据不正确');const ids=new Set<string>(),contacts:Contact[]=[];for(const c of v.contacts){if(!c||!validString(c.id,64)||ids.has(c.id)||!validString(c.name,80)||!validString(c.icon,32)||!validString(c.url,2048)||!validUrl(c.url)||!Number.isFinite(c.order)||typeof c.enabled!=='boolean')return fail('联系方式数据不正确');ids.add(c.id);contacts.push({id:c.id,name:c.name.trim(),icon:c.icon,url:c.url,order:c.order,enabled:c.enabled})}contacts.sort((a,b)=>a.order-b.order);await writeJson(env.PROFILE_KV,'contacts',contacts);return json(contacts,200,cors)}
 if(p==='/api/admin/settings'&&m==='PUT'){const v=await body(req);if(!v||!validString(v.title,100)||!validString(v.description,300)||!validString(v.displayName,80)||!['system','light','dark'].includes(String(v.defaultTheme)))return fail('网站设置格式不正确');const s:Settings={title:v.title.trim(),description:v.description.trim(),displayName:v.displayName.trim(),defaultTheme:v.defaultTheme as Settings['defaultTheme']};await writeJson(env.PROFILE_KV,'settings',s);return json(s,200,cors)}
 if(p==='/api/admin/avatar'&&m==='POST'){const type=req.headers.get('Content-Type')??'',len=Number(req.headers.get('Content-Length')??0);if(len>2*1024*1024)return fail('头像不能超过 2 MiB',413);const reader=req.body?.getReader();if(!reader)return fail('头像文件为空');const chunks:Uint8Array[]=[];let total=0;while(true){const part=await reader.read();if(part.done)break;total+=part.value.byteLength;if(total>2*1024*1024){await reader.cancel();return fail('头像不能超过 2 MiB',413)}chunks.push(part.value)}const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}if(!isImage(bytes,type))return fail('仅支持真实 PNG、JPEG、WebP 或 GIF 图片',415);let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));await env.PROFILE_KV.put('avatar',JSON.stringify({type,data:btoa(binary)}));return json({url:`/api/avatar?v=${randomToken()}`},200,cors)}
 if(p==='/api/admin/avatar'&&m==='DELETE'){await env.PROFILE_KV.delete('avatar');return json(null,200,cors)}
 return fail('未找到接口',404)
}
export default {async fetch(request:Request,env:Env){try{return await handle(request,env)}catch{ return json('服务器暂时无法处理请求',500,{'Cache-Control':'no-store'})}}};
