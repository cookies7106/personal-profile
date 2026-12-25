export type Contact={id:string;name:string;icon:string;url:string;order:number;enabled:boolean};
export type Profile={name:string;bio:string};
export type Settings={title:string;description:string;displayName:string;defaultTheme:'system'|'light'|'dark'};
type ApiResponse<T>={ok:boolean;data?:T;error?:unknown};
let csrf='';
export async function api<T>(path:string,method='GET',data?:unknown):Promise<T>{
 const r=await fetch(path,{method,credentials:'same-origin',headers:{...(data instanceof FormData?{}:{'Content-Type':'application/json'}),...(method!=='GET'&&path.startsWith('/api/admin/')?{'X-CSRF-Token':csrf}:{})},body:data instanceof FormData?data:data===undefined?undefined:JSON.stringify(data)});
 const j=await r.json().catch(()=>null) as ApiResponse<T>|null;
 if(!r.ok||!j||j.ok!==true)throw new Error(j&&typeof j.error==='string'?j.error:'请求失败');
 return j.data as T;
}
export const setCsrf=(v:string)=>{csrf=v};
export const getCsrf=()=>csrf;
