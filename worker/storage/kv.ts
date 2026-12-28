import type { Contact, Profile, PublicNetworkService, Settings, StoredServiceIcon } from '../types';
export interface StoredAvatar{type:'image/png'|'image/jpeg'|'image/webp'|'image/gif';data:string}
const defaults = {
 profile:{name:'Your Name',bio:''} satisfies Profile,
 contacts:[{id:'github',name:'GitHub',icon:'github',url:'https://github.com/',order:0,enabled:true}] satisfies Contact[],
 settings:{title:'Personal profile',description:'A small place to find me.',displayName:'Your Name',defaultTheme:'system'} satisfies Settings
};
export async function readJson<T>(kv:KVNamespace,key:string,fallback:T):Promise<T>{
 const raw=await kv.get(key); if(!raw)return structuredClone(fallback);
 try{return JSON.parse(raw) as T}catch{throw new Error(`Stored data for ${key} is invalid`)}
}
export const getProfile=(kv:KVNamespace)=>readJson(kv,'profile',defaults.profile);
export const getContacts=(kv:KVNamespace)=>readJson(kv,'contacts',defaults.contacts);
export const getSettings=(kv:KVNamespace)=>readJson(kv,'settings',defaults.settings);
export const getPublicServices=(kv:KVNamespace)=>readJson<PublicNetworkService[]>(kv,'public-services',[]);
export async function getServiceIcon(kv:KVNamespace,id:string):Promise<StoredServiceIcon|null>{
 const raw=await kv.get(`public-service-icon:${id}`);
 if(!raw)return null;
 const value=JSON.parse(raw) as Partial<StoredServiceIcon>;
 if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(value.type??'')||typeof value.data!=='string'||value.data.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(value.data))throw new Error('Stored service icon data is invalid');
 return value as StoredServiceIcon;
}
export async function getAvatar(kv:KVNamespace):Promise<StoredAvatar|null>{
 const raw=await kv.get('avatar');
 if(!raw)return null;
 const value=JSON.parse(raw) as Partial<StoredAvatar>;
 if(!['image/png','image/jpeg','image/webp','image/gif'].includes(value.type??'')||typeof value.data!=='string'||value.data.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(value.data))throw new Error('Stored avatar data is invalid');
 return value as StoredAvatar;
}
export async function writeJson(kv:KVNamespace,key:string,value:unknown){await kv.put(key,JSON.stringify(value));}
