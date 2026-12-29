import {useEffect,useState} from 'react';
import {api,type SiteStats} from '../lib/api';
import {useTranslation,type Locale} from '../i18n';

export function calculateUptime(launchDate:string|null,now:Date){
 if(!launchDate)return null;
 const start=Date.parse(`${launchDate}T00:00:00.000Z`),elapsed=now.getTime()-start;
 if(!Number.isFinite(start)||elapsed<0)return null;
 const totalMinutes=Math.floor(elapsed/60_000);
 return {days:Math.floor(totalMinutes/1440),hours:Math.floor(totalMinutes%1440/60),minutes:totalMinutes%60};
}

export function AboutWebsite({launchDate,displayName,locale}:{launchDate:string|null;displayName:string;locale:Locale}){
 const {t}=useTranslation();
 const [now,setNow]=useState(()=>new Date());
 const [visitCount,setVisitCount]=useState<number|null>(null);
 const [statsUnavailable,setStatsUnavailable]=useState(false);
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),60_000);return()=>window.clearInterval(timer)},[]);
 useEffect(()=>{let active=true;api<SiteStats>('/api/stats').then(stats=>{if(active&&Number.isSafeInteger(stats.visitCount)&&stats.visitCount>=0)setVisitCount(stats.visitCount)}).catch(()=>{if(active)setStatsUnavailable(true)});return()=>{active=false}},[]);
 const parts=calculateUptime(launchDate,now);
 const number=new Intl.NumberFormat(locale).format;
 const uptime=parts?`${number(parts.days)} ${t('about.days')} ${number(parts.hours)} ${t('about.hours')} ${number(parts.minutes)} ${t('about.minutes')}`:launchDate?t('about.notLaunched'):t('about.notConfigured');
 return <footer className="about-website" aria-labelledby="about-website-title">
  <h2 id="about-website-title">{t('about.title')}</h2>
  <dl className="about-website-details">
   <div><dt>{t('about.uptime')}</dt><dd>{uptime}</dd></div>
   <div><dt>{t('about.visitCount')}</dt><dd>{visitCount===null?(statsUnavailable?t('about.unavailable'):'—'):number(visitCount)}</dd></div>
  </dl>
  <p className="about-website-copyright">© {now.getFullYear()}{displayName.trim()?` ${displayName.trim()}`:''}</p>
 </footer>;
}
