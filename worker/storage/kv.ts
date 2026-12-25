import type { Contact, Profile, Settings } from '../types';
const defaults = {
 profile:{name:'Your Name',bio:''} satisfies Profile,
 contacts:[{id:'github',name:'GitHub',icon:'github',url:'https://github.com/',order:0,enabled:true}] satisfies Contact[],
 settings:{title:'个人主页',description:'欢迎来到我的个人主页。',displayName:'Your Name',defaultTheme:'system'} satisfies Settings
};
export async function readJson<T>(kv:KVNamespace,key:string,fallback:T):Promise<T>{
 const raw=await kv.get(key); if(!raw)return structuredClone(fallback);
 try{return JSON.parse(raw) as T}catch{throw new Error(`Stored data for ${key} is invalid`)}
}
export const getProfile=(kv:KVNamespace)=>readJson(kv,'profile',defaults.profile);
export const getContacts=(kv:KVNamespace)=>readJson(kv,'contacts',defaults.contacts);
export const getSettings=(kv:KVNamespace)=>readJson(kv,'settings',defaults.settings);
export async function writeJson(kv:KVNamespace,key:string,value:unknown){await kv.put(key,JSON.stringify(value));}
