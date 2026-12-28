import {useEffect,useRef,useState,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import {Globe2,Monitor,Moon,Sun} from 'lucide-react';
import {useTranslation,type Locale} from '../i18n';
import type {Settings} from '../lib/api';

type ThemeMode=Settings['defaultTheme'];
const localeOptions:Locale[]=['en','zh-CN','zh-TW'];
export function UtilityBar({defaultTheme='system',navigation=false}:{defaultTheme?:ThemeMode;navigation?:boolean}){
 const {locale,t,setLocale}=useTranslation();
 const [mode,setMode]=useState<ThemeMode>(()=>{try{return (localStorage.getItem('theme') as ThemeMode)||defaultTheme}catch{return defaultTheme}});
 useEffect(()=>{try{if(!localStorage.getItem('theme'))setMode(defaultTheme)}catch{}},[defaultTheme]);
 useEffect(()=>{
  const media=window.matchMedia('(prefers-color-scheme: dark)');
  const apply=()=>{const resolved=mode==='system'?(media.matches?'dark':'light'):mode;document.documentElement.dataset.theme=resolved;document.querySelector('meta[name=\"theme-color\"]')?.setAttribute('content',resolved==='dark'?'#111116':'#f7f7fb')};
  apply();media.addEventListener('change',apply);return()=>media.removeEventListener('change',apply);
 },[mode]);
 function cycleTheme(){const next:ThemeMode=mode==='system'?'light':mode==='light'?'dark':'system';setMode(next);try{localStorage.setItem('theme',next)}catch{}}
 const [menuOpen,setMenuOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!menuOpen)return;
  menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
  const outside=(event:PointerEvent)=>{if(!menu.current?.contains(event.target as Node)&&!trigger.current?.contains(event.target as Node))setMenuOpen(false)};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){setMenuOpen(false);trigger.current?.focus()}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)};
 },[menuOpen]);
 function menuKeyDown(event:ReactKeyboardEvent<HTMLDivElement>){
  const keys=['ArrowDown','ArrowUp','Home','End'];if(!keys.includes(event.key))return;const options=[...menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')??[]];if(!options.length)return;event.preventDefault();const current=options.indexOf(document.activeElement as HTMLButtonElement);const next=event.key==='Home'?0:event.key==='End'?options.length-1:event.key==='ArrowDown'?(current+1)%options.length:(current<=0?options.length-1:current-1);options[next]?.focus();
 }
 const themeIcon=mode==='light'?<Sun aria-hidden="true"/>:mode==='dark'?<Moon aria-hidden="true"/>:<Monitor aria-hidden="true"/>;
 const controls=<div className={navigation?'site-navbar-controls':'utility-bar'} role="group" aria-label={t('toolbar.label')}>
  <button className="icon-button" type="button" aria-label={`${t('theme.label')}: ${t(`theme.${mode}` as 'theme.system'|'theme.light'|'theme.dark')}`} title={`${t('theme.label')}: ${t(`theme.${mode}` as 'theme.system'|'theme.light'|'theme.dark')}`} onClick={cycleTheme}>{themeIcon}</button>
  <div className="language-control">
   <button ref={trigger} className="icon-button" type="button" aria-label={t('language.choose')} aria-haspopup="menu" aria-expanded={menuOpen} title={t('language.label')} onClick={()=>setMenuOpen(value=>!value)}><Globe2 aria-hidden="true"/></button>
   {menuOpen&&<div className="language-menu" role="menu" aria-label={t('language.choose')} ref={menu} onKeyDown={menuKeyDown}>{localeOptions.map(option=><button key={option} type="button" role="menuitemradio" aria-checked={locale===option} tabIndex={locale===option?0:-1} className={`language-option${locale===option?' selected':''}`} onClick={()=>{setLocale(option);setMenuOpen(false);trigger.current?.focus()}}>{t(`language.${option}` as 'language.en'|'language.zh-CN'|'language.zh-TW')}<span className="language-check" aria-hidden="true">{locale===option?'✓':''}</span></button>)}</div>}
  </div>
 </div>;
 if(!navigation)return controls;
 return <header className="site-navbar" aria-label={t('toolbar.label')}>
  <nav className="site-nav-links" aria-label={t('navigation.label')}>
   <button type="button" className="site-nav-button">{t('navigation.blog')}</button>
   <a href="/projects" className="site-nav-button" aria-current={window.location.pathname.replace(/\/$/,'')==='/projects'?'page':undefined}>{t('navigation.projects')}</a>
  </nav>
  {controls}
 </header>;
}
