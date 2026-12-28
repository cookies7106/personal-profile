import {useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,ImagePlus,Plus,Save,Server,Trash2} from 'lucide-react';
import {api,uploadServiceIcon,type PublicNetworkService} from '../lib/api';
import {useTranslation} from '../i18n';

function ServicePreviewIcon({service}:{service:PublicNetworkService}){
 const [failed,setFailed]=useState(false);
 if(!service.icon||failed)return <Server size={23} aria-hidden="true"/>;
 return <img src={service.icon} alt="" onError={()=>setFailed(true)}/>;
}

function ServiceIconUpload({disabled,hasIcon,onFile,onUnavailable}:{disabled:boolean;hasIcon:boolean;onFile:(file:File)=>Promise<void>;onUnavailable:()=>void}){
 const input=useRef<HTMLInputElement>(null);
 const {t}=useTranslation();
 return <>
  <button type="button" className="upload service-icon-upload" aria-disabled={disabled} onClick={()=>{if(disabled){onUnavailable();return}input.current?.click()}}><ImagePlus size={17}/>{hasIcon?t('services.replaceIcon'):t('services.uploadIcon')}</button>
  <input ref={input} className="service-icon-input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" disabled={disabled} onChange={event=>{const element=event.currentTarget,file=element.files?.[0];if(file)void onFile(file).finally(()=>{element.value=''})}}/>
 </>;
}

export function PublicNetworkServicesManager(){
 const {t}=useTranslation();
 const [services,setServices]=useState<PublicNetworkService[]>([]),[savedIds,setSavedIds]=useState<Set<string>>(new Set()),[message,setMessage]=useState(''),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false);
 useEffect(()=>{let active=true;api<PublicNetworkService[]>('/api/admin/services').then(value=>{if(!active)return;const ordered=[...value].sort((a,b)=>a.order-b.order);setServices(ordered);setSavedIds(new Set(ordered.map(service=>service.id)))}).catch(()=>{if(active)setMessage(t('services.loadError'))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[t]);
 function patch(id:string,values:Partial<PublicNetworkService>){setServices(current=>current.map(service=>service.id===id?{...service,...values}:service))}
 async function saveServices(next=services){setSaving(true);setMessage('');try{const saved=await api<PublicNetworkService[]>('/api/admin/services','PUT',{services:next.map((service,order)=>({...service,name:service.name.trim(),description:service.description.trim(),url:service.url?.trim()||null,order}))});const ordered=[...saved].sort((a,b)=>a.order-b.order);setServices(ordered);setSavedIds(new Set(ordered.map(service=>service.id)));setMessage(t('services.saveSuccess'))}catch(error){setMessage((error as Error).message)}finally{setSaving(false)}}
 async function changeIcon(id:string,file:File){
  if(file.size>256*1024){setMessage(t('errors.serviceIconTooLarge'));return}
  if(!savedIds.has(id)){setMessage(t('services.saveFirst'));return}
  setMessage('');try{const saved=await uploadServiceIcon(id,file);patch(id,{icon:saved.icon});setMessage(t('services.iconSuccess'))}catch(error){setMessage((error as Error).message)}
 }
 async function removeIcon(service:PublicNetworkService){
  if(!service.icon||!savedIds.has(service.id))return;
  setMessage('');try{const saved=await api<PublicNetworkService>(`/api/admin/services/${encodeURIComponent(service.id)}/icon`,'DELETE',{});patch(service.id,{icon:saved.icon});setMessage(t('services.iconRemoved'))}catch(error){setMessage((error as Error).message)}
 }
 function move(index:number,delta:number){setServices(current=>{const next=[...current],target=index+delta;if(target<0||target>=next.length)return current;[next[index],next[target]]=[next[target],next[index]];return next.map((service,order)=>({...service,order}))})}
 function add(){setServices(current=>[...current,{id:crypto.randomUUID(),name:'',description:'',icon:null,url:null,order:current.length}])}
 function remove(service:PublicNetworkService){if(window.confirm(t('services.deleteConfirm')))setServices(current=>current.filter(item=>item.id!==service.id).map((item,order)=>({...item,order})))}
 return <section className="panel public-services-manager" id="public-services-admin">
  <div className="section-head"><div><h2>{t('services.title')}</h2><p className="muted services-admin-hint">{t('services.adminHint')}</p></div><button type="button" className="secondary" onClick={add}><Plus size={17}/>{t('services.add')}</button></div>
  {loading?<p className="muted">{t('home.loading')}</p>:!services.length?<p className="muted">{t('services.emptyAdmin')}</p>:services.map((service,index)=><article className="service-editor" key={service.id}>
   <div className="service-editor-preview"><span className="service-icon-frame"><ServicePreviewIcon key={service.icon??'default'} service={service}/></span><div className="service-preview-copy"><strong>{service.name||t('services.name')}</strong><span>{service.description||t('services.description')}</span></div></div>
   <div className="service-editor-fields"><label>{t('services.name')}<input value={service.name} maxLength={100} onChange={event=>patch(service.id,{name:event.target.value})}/></label><label>{t('services.description')}<textarea value={service.description} maxLength={500} onChange={event=>patch(service.id,{description:event.target.value})}/></label><label>{t('services.url')}<input type="url" value={service.url??''} placeholder="https://" onChange={event=>patch(service.id,{url:event.target.value||null})}/></label></div>
   <div className="service-editor-actions"><ServiceIconUpload disabled={!savedIds.has(service.id)} hasIcon={Boolean(service.icon)} onFile={file=>changeIcon(service.id,file)} onUnavailable={()=>setMessage(t('services.saveFirst'))}/><small className="field-hint">{savedIds.has(service.id)?t('services.iconHint'):t('services.saveFirst')}</small>{service.icon&&<button type="button" className="text-button" onClick={()=>void removeIcon(service)}>{t('services.removeIcon')}</button>}<button type="button" className="tiny" aria-label={t('services.moveUp')} title={t('services.moveUp')} disabled={!index} onClick={()=>move(index,-1)}><ArrowUp size={17}/></button><button type="button" className="tiny" aria-label={t('services.moveDown')} title={t('services.moveDown')} disabled={index===services.length-1} onClick={()=>move(index,1)}><ArrowDown size={17}/></button><button type="button" className="tiny danger" aria-label={t('services.delete')} title={t('services.delete')} onClick={()=>remove(service)}><Trash2 size={17}/></button></div>
  </article>)}
  <div className="service-manager-footer"><button type="button" className="primary" disabled={loading||saving} onClick={()=>void saveServices()}><Save size={16}/>{saving?t('status.saved'):t('services.save')}</button>{message&&<p role="status" aria-live="polite" className="status">{message}</p>}</div>
 </section>;
}
