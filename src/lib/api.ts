import {localizeApiError,t} from '../i18n';
export type Contact={id:string;name:string;icon:string;url:string;order:number;enabled:boolean};
export type Profile={name:string;bio:string};
export type Settings={title:string;description:string;displayName:string;defaultTheme:'system'|'light'|'dark';showAboutWebsite:boolean;launchDate:string|null};
export type SiteStats={visitCount:number};
export type PublicNetworkService={id:string;name:string;description:string;icon:string|null;url:string|null;order:number};
type ApiResponse<T>={ok:boolean;data?:T;error?:unknown};
let csrf='';
export async function api<T>(path:string,method='GET',data?:unknown):Promise<T>{
 let r:Response;
 try{r=await fetch(path,{method,credentials:'same-origin',headers:{...(data instanceof FormData?{}:{'Content-Type':'application/json'}),...(method!=='GET'&&path.startsWith('/api/admin/')?{'X-CSRF-Token':csrf}:{})},body:data instanceof FormData?data:data===undefined?undefined:JSON.stringify(data)})}
 catch{throw new Error(t('errors.network'))}
 const j=await r.json().catch(()=>null) as ApiResponse<T>|null;
 if(!r.ok||!j||j.ok!==true)throw new Error(j&&typeof j.error==='string'?localizeApiError(j.error):t('errors.request'));
 return j.data as T;
}
export async function uploadAvatar(file:File):Promise<{url:string}>{
 let response:Response;
 try{response=await fetch('/api/admin/avatar',{method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':csrf},body:file})}
 catch{throw new Error(t('errors.network'))}
 const result=await response.json().catch(()=>null) as ApiResponse<{url:string}>|null;
 if(!response.ok||!result||result.ok!==true)throw new Error(result&&typeof result.error==='string'?localizeApiError(result.error):t('errors.avatarUpload'));
 return result.data as {url:string};
}
export async function uploadServiceIcon(id:string,file:File):Promise<PublicNetworkService>{
 let response:Response;
 try{response=await fetch(`/api/admin/services/${encodeURIComponent(id)}/icon`,{method:'POST',credentials:'same-origin',headers:{'X-CSRF-Token':csrf,'Content-Type':file.type},body:file})}
 catch{throw new Error(t('errors.network'))}
 const result=await response.json().catch(()=>null) as ApiResponse<PublicNetworkService>|null;
 if(!response.ok||!result||result.ok!==true)throw new Error(result&&typeof result.error==='string'?localizeApiError(result.error):t('errors.serviceIconUploadError'));
 return result.data as PublicNetworkService;
}
export const setCsrf=(v:string)=>{csrf=v};
export const getCsrf=()=>csrf;
