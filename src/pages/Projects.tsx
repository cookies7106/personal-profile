import {useEffect,useState} from 'react';
import {AboutWebsite} from '../components/AboutWebsite';
import {PublicNetworkServices} from '../components/PublicNetworkServices';
import {UtilityBar} from '../components/UtilityBar';
import {useTranslation} from '../i18n';
import {api,type PublicNetworkService,type Settings} from '../lib/api';

export function Projects(){
 const {t,locale}=useTranslation();
 const [services,setServices]=useState<PublicNetworkService[]|null>(null);
 const [loadFailed,setLoadFailed]=useState(false);
 const [settings,setSettings]=useState<Settings|null>(null);
 useEffect(()=>{let active=true;api<PublicNetworkService[]>('/api/services').then(value=>{if(active)setServices(value)}).catch(()=>{if(active){setLoadFailed(true);setServices([])}});return()=>{active=false}},[]);
 useEffect(()=>{let active=true;api<Settings>('/api/settings').then(value=>{if(active)setSettings(value)}).catch(()=>{if(active)setSettings(null)});return()=>{active=false}},[]);
 useEffect(()=>{document.title=`${t('navigation.projects')} · ${settings?.title||t('app.title')}`},[locale,settings?.title,t]);
 return <main className="projects-page"><UtilityBar navigation defaultTheme={settings?.defaultTheme}/><header className="projects-heading"><h1>{t('navigation.projects')}</h1></header>{services===null?<p className="projects-empty" role="status">{t('services.loading')}</p>:services.length?<PublicNetworkServices services={services}/>:<section className="projects-empty" aria-labelledby="projects-services-title"><h2 id="projects-services-title">{t('services.title')}</h2><p>{t(loadFailed?'services.loadError':'services.emptyPublic')}</p></section>}{settings&&settings.showAboutWebsite!==false&&<AboutWebsite launchDate={settings.launchDate??null} displayName={settings.displayName} locale={locale}/>}</main>;
}
