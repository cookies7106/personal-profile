import {useState} from 'react';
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
 if(!services.length)return null;
 return <section className="public-services" id="public-network-services" aria-labelledby="public-services-title">
  <h2 id="public-services-title">{t('services.title')}</h2>
  <div className="public-services-list">{[...services].sort((a,b)=>a.order-b.order).map(service=>{
   const content=<><span className="public-service-icon"><ServiceIcon key={service.icon??'default'} service={service}/></span><span className="public-service-copy"><strong>{service.name}</strong>{service.description&&<span className="public-service-description">{service.description}</span>}</span></>;
   return service.url?<a className="public-service-row" key={service.id} href={service.url} target="_blank" rel="noopener noreferrer">{content}</a>:<article className="public-service-row" key={service.id}>{content}</article>;
  })}</div>
 </section>;
}
