import {useEffect,useMemo,useRef,useState,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import {ChevronDown} from 'lucide-react';
import {contactIconRegistry,ContactIcon,getContactIcon,type IconCategory} from './contactIcons';
import {useTranslation} from '../i18n';

const categoryOrder:IconCategory[]=['social','messaging','developer','other'];
const categoryKey:Record<IconCategory,'contacts.categories.social'|'contacts.categories.messaging'|'contacts.categories.developer'|'contacts.categories.other'>={social:'contacts.categories.social',messaging:'contacts.categories.messaging',developer:'contacts.categories.developer',other:'contacts.categories.other'};
export function ContactIconPicker({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const {t}=useTranslation(),[open,setOpen]=useState(false),[query,setQuery]=useState('');
 const root=useRef<HTMLDivElement>(null),search=useRef<HTMLInputElement>(null);
 const selected=getContactIcon(value);
 const options=useMemo(()=>contactIconRegistry.filter(option=>`${t(option.labelKey)} ${option.id}`.toLowerCase().includes(query.trim().toLowerCase())),[query,t]);
 useEffect(()=>{if(!open)return;search.current?.focus();const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false)};const keyboard=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false)}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard)}},[open]);
 function navigateOptions(event:ReactKeyboardEvent<HTMLDivElement>){
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  const buttons=[...root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]')??[]];if(!buttons.length)return;event.preventDefault();
  const current=buttons.indexOf(document.activeElement as HTMLButtonElement);let next=event.key==='Home'?0:event.key==='End'?buttons.length-1:event.key==='ArrowDown'?(current+1)%buttons.length:(current<=0?buttons.length-1:current-1);buttons[next]?.focus();
 }
 return <div className="icon-picker" ref={root} onKeyDown={navigateOptions}>
  <button type="button" className="icon-picker-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><ContactIcon name={selected.id} size={19}/><span>{t(selected.labelKey)}</span><ChevronDown size={16}/></button>
  {open&&<div className="icon-picker-popover"><input ref={search} className="icon-search" type="search" placeholder={t('contacts.searchIcons')} aria-label={t('contacts.searchIcons')} value={query} onChange={e=>setQuery(e.target.value)}/><div className="icon-options" role="listbox" aria-label={t('contacts.icon')}>
   {categoryOrder.map(category=>{const matches=options.filter(option=>option.category===category);if(!matches.length)return null;return <section className="icon-category" key={category}><h3>{t(categoryKey[category])}</h3><div className="icon-option-grid">{matches.map(option=><button type="button" role="option" aria-selected={selected.id===option.id} className={`icon-option${selected.id===option.id?' selected':''}`} key={option.id} onClick={()=>{onChange(option.id);setOpen(false);setQuery('')}}><ContactIcon name={option.id} size={18}/><span>{t(option.labelKey)}</span></button>)}</div></section>})}
   {!options.length&&<p className="icon-empty">{t('contacts.noIcons')}</p>}
  </div></div>}
 </div>;
}
