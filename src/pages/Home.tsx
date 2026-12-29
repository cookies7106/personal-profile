import {useEffect,useState} from 'react';
import {api,type Contact,type Profile,type Settings} from '../lib/api';
import {ContactIcon} from '../components/contactIcons';
import {PublicNetworkServices} from '../components/PublicNetworkServices';
import {UtilityBar} from '../components/UtilityBar';
import {useTranslation} from '../i18n';
import type {PublicNetworkService} from '../lib/api';
import {AboutWebsite} from '../components/AboutWebsite';

export function Home(){
 const {t,locale}=useTranslation();
 const [profile,setProfile]=useState<Profile|null>(null),[contacts,setContacts]=useState<Contact[]>([]),[settings,setSettings]=useState<Settings|null>(null),[services,setServices]=useState<PublicNetworkService[]>([]),[failed,setFailed]=useState(false);
 useEffect(()=>{let active=true;Promise.all([api<Profile>('/api/profile'),api<Contact[]>('/api/contacts'),api<Settings>('/api/settings')]).then(([p,c,s])=>{if(!active)return;setProfile(p);setContacts(c);setSettings(s)}).catch(()=>{if(active)setFailed(true)});return()=>{active=false}},[]);
 useEffect(()=>{let active=true;api<PublicNetworkService[]>('/api/services').then(value=>{if(active)setServices(value)}).catch(()=>{if(active)setServices([])});return()=>{active=false}},[]);
 useEffect(()=>{document.title=settings?.title||t('app.title')},[settings?.title,locale,t]);
 return <main className="home"><UtilityBar navigation defaultTheme={settings?.defaultTheme}/><section className="profile-card">
  <div className="avatar-wrap">
   {profile&&<img className="avatar" src="/api/avatar" alt={t('home.avatarAlt',{name:profile.name})} onError={event=>{event.currentTarget.style.display='none';event.currentTarget.nextElementSibling?.classList.remove('hidden')}}/>}
   <div className={`avatar-fallback${profile?'':' loading-avatar'}${profile?' hidden':''}`} role="img" aria-label={t('home.defaultAvatar')}>{(profile?.name??'P').slice(0,1)}</div>
  </div>
  <h1>{profile?.name??(failed?t('home.loadError'):t('home.loading'))}</h1>
  <p className="subtitle">{settings?.description??(failed?'':t('home.loading'))}</p>
  {contacts.length>0?<nav className="contacts" aria-label={t('home.contactsLabel')}>{contacts.map(contact=><a className="contact" key={contact.id} href={contact.url} target="_blank" rel="noopener noreferrer" aria-label={contact.name}><ContactIcon name={contact.icon} size={20}/><span>{contact.name}</span></a>)}</nav>:profile&&!failed?<p className="empty-state">{t('home.noContacts')}</p>:null}
 </section><PublicNetworkServices services={services}/>{settings&&settings.showAboutWebsite!==false&&<AboutWebsite launchDate={settings.launchDate??null} displayName={settings.displayName} locale={locale}/>}</main>;
}
