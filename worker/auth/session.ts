import type { Env, Session } from '../types';
const encoder=new TextEncoder();
export const randomToken=()=>{const b=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')};
export async function digest(value:string){const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(value));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('')}
export function cookie(name:string,value:string,secure:boolean,maxAge:number){return `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure?'; Secure':''}`}
export function parseCookies(header:string|null){return Object.fromEntries((header??'').split(';').map(v=>v.trim().split(/=(.*)/s).slice(0,2)).filter(x=>x[0])) as Record<string,string>}
export async function createSession(env:Env){const id=randomToken(),csrf=randomToken();const data:Session={csrf,createdAt:Date.now()};await env.PROFILE_KV.put(`session:${await digest(id)}`,JSON.stringify(data),{expirationTtl:60*60*12});return {id,csrf}}
export async function getSession(req:Request,env:Env){const id=parseCookies(req.headers.get('Cookie')).pp_session;if(!id)return null;const raw=await env.PROFILE_KV.get(`session:${await digest(id)}`);if(!raw)return null;try{return {id,data:JSON.parse(raw) as Session}}catch{return null}}
export async function destroySession(id:string,env:Env){await env.PROFILE_KV.delete(`session:${await digest(id)}`)}
