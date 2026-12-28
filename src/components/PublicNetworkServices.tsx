import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Server} from 'lucide-react';
import type {PublicNetworkService} from '../lib/api';
import {useTranslation} from '../i18n';

function ServiceIcon({service}:{service:PublicNetworkService}){
 const [failed,setFailed]=useState(false);
 if(!service.icon||failed)return <Server size={23} strokeWidth={1.8} aria-hidden="true"/>;
 return <img src={service.icon} alt="" loading="lazy" onError={()=>setFailed(true)}/>;
}

export function PublicNetworkServices({services}:{services:PublicNetworkService[]}){
 const {t}=useTranslation();
 const section=useRef<HTMLElement>(null);
 useEffect(()=>{
  const root=section.current;
  if(!root||!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const targets=[...root.querySelectorAll<HTMLElement>('.public-services-title,.public-service-row')];
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(!entry.isIntersecting)return;
   entry.target.classList.add('reveal-visible');observer.unobserve(entry.target);
  }),{threshold:.1,rootMargin:'0px 0px -5% 0px'});
  targets.forEach(target=>{target.classList.add('reveal-ready');observer.observe(target)});
  return()=>observer.disconnect();
 },[services]);
 if(!services.length)return null;
 return <section ref={section} className="public-services" id="public-network-services" aria-labelledby="public-services-title">
  <h2 className="public-services-title" id="public-services-title">{t('services.title')}</h2>
  <div className="public-services-list">{[...services].sort((a,b)=>a.order-b.order).map((service,index)=>{
   const content=<><span className="public-service-icon"><ServiceIcon key={service.icon??'default'} service={service}/></span><span className="public-service-copy"><strong>{service.name}</strong>{service.description&&<span className="public-service-description">{service.description}</span>}</span></>;
   const style={'--reveal-delay':`${Math.min(index*120,480)}ms`} as CSSProperties;
   return service.url?<a className="public-service-row" style={style} key={service.id} href={service.url} target="_blank" rel="noopener noreferrer">{content}</a>:<article className="public-service-row" style={style} key={service.id}>{content}</article>;
  })}</div>
 </section>;
}
