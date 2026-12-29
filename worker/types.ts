export interface Env { PROFILE_KV: KVNamespace; LOGIN_LIMITER: RateLimit; ADMIN_PASSWORD: string; ASSETS: Fetcher }
export interface Contact { id:string; name:string; icon:string; url:string; order:number; enabled:boolean }
export interface Profile { name:string; bio:string }
export interface Settings { title:string; description:string; displayName:string; defaultTheme:'system'|'light'|'dark'; showAboutWebsite:boolean; launchDate:string|null }
export interface SiteStats { visitCount:number }
export interface PublicNetworkService { id:string; name:string; description:string; icon:string|null; url:string|null; order:number }
export interface StoredServiceIcon { type:'image/png'|'image/jpeg'|'image/webp'|'image/svg+xml'; data:string }
export interface Session { csrf:string; createdAt:number }
