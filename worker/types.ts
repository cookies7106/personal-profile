export interface Env { PROFILE_KV: KVNamespace; LOGIN_LIMITER: RateLimit; ADMIN_PASSWORD: string; ASSETS: Fetcher }
export interface Contact { id:string; name:string; icon:string; url:string; order:number; enabled:boolean }
export interface Profile { name:string; bio:string }
export interface Settings { title:string; description:string; displayName:string; defaultTheme:'system'|'light'|'dark' }
export interface Session { csrf:string; createdAt:number }
