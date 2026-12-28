import {useSyncExternalStore} from 'react';
import en from './en.json';
import zhCN from './zh-CN.json';
import zhTW from './zh-TW.json';

export type Locale='en'|'zh-CN'|'zh-TW';
export type MessageKey=keyof typeof en & string;
const messages:Record<Locale,Record<MessageKey,string>>={en, 'zh-CN':zhCN, 'zh-TW':zhTW};
const listeners=new Set<()=>void>();
function readSavedLocale():Locale{
  try{const value=localStorage.getItem('locale');return value==='zh-CN'||value==='zh-TW'?value:'en'}catch{return 'en'}
}
let currentLocale:Locale=readSavedLocale();
function subscribe(listener:()=>void){listeners.add(listener);return()=>listeners.delete(listener)}
function getSnapshot(){return currentLocale}
export function setLocale(locale:Locale){
  currentLocale=locale;
  try{localStorage.setItem('locale',locale)}catch{}
  if(typeof document!=='undefined')document.documentElement.lang=locale;
  listeners.forEach(listener=>listener());
}
export function t(key:MessageKey,values:Record<string,string|number>={}):string{
  let value=messages[currentLocale][key]||messages.en[key]||key;
  for(const [name,replacement] of Object.entries(values))value=value.replaceAll(`{${name}}`,String(replacement));
  return value;
}
export function useTranslation(){
  const locale=useSyncExternalStore(subscribe,getSnapshot,getSnapshot);
  return {locale,t,setLocale};
}
const apiErrorKeys:Record<string,MessageKey>={
  '请先登录':'errors.unauthorized','密码错误':'errors.invalidPassword','尝试次数过多，请稍后再试':'errors.rateLimited',
  'CSRF 验证失败':'errors.csrf','姓名或简介格式不正确':'errors.invalidProfile','联系方式数据不正确':'errors.invalidContacts',
  '网站设置格式不正确':'errors.invalidSettings','头像文件为空':'errors.avatarEmpty','头像不能超过 2 MiB':'errors.avatarTooLarge',
  '仅支持真实 PNG、JPEG、WebP 或 GIF 图片':'errors.avatarType','服务器暂时无法处理请求':'errors.server','请求失败':'errors.request',
  '公共网络服务数据不正确':'errors.invalidServices','服务地址必须使用 HTTP 或 HTTPS':'errors.invalidServiceUrl',
  '找不到公共网络服务':'errors.serviceNotFound','服务图标文件为空':'errors.serviceIconInvalid',
  '服务图标不能超过 256 KiB':'errors.serviceIconTooLarge','SVG 图标包含不安全内容或格式无效':'errors.serviceIconInvalid',
  '服务图标文件格式无效':'errors.serviceIconInvalid','仅支持 PNG、JPEG、WebP 或安全 SVG 图标':'errors.serviceIconInvalid'
};
export function localizeApiError(message:string):string{return apiErrorKeys[message]?t(apiErrorKeys[message]):t('errors.request')}
