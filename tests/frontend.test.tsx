import {afterEach,describe,it,expect,vi} from 'vitest';
import {act} from 'react';
import {createRoot} from 'react-dom/client';
import {PublicNetworkServicesManager} from '../src/components/PublicNetworkServicesManager';
import {Admin} from '../src/pages/Admin';
import {NotFound} from '../src/pages/NotFound';
import {calculateUptime} from '../src/components/AboutWebsite';

function installMatchMedia(){
 const implementation=vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()} as unknown as MediaQueryList));
 Object.defineProperty(window,'matchMedia',{configurable:true,writable:true,value:implementation});
 vi.stubGlobal('matchMedia',implementation);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
}

describe('frontend',()=>{
 afterEach(()=>{document.body.innerHTML='';localStorage.clear();Reflect.deleteProperty(window,'matchMedia');vi.unstubAllGlobals();vi.restoreAllMocks();vi.resetModules()});
 it('renders the profile, default avatar fallback and enabled contacts',async()=>{
  document.body.innerHTML='<div id="root"></div>';
  installMatchMedia();
  vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{const path=String(input);const data=path.endsWith('/api/profile')?{name:'Mina'}:path.endsWith('/api/contacts')?[{id:'mail',name:'Email',icon:'email',url:'mailto:hello@example.com',order:0,enabled:true}]:path.endsWith('/api/services')?[]:path.endsWith('/api/stats')?{visitCount:1234}:{title:'Mina 的主页',description:'保持联系',displayName:'Mina',defaultTheme:'system',showAboutWebsite:true,launchDate:null};return new Response(JSON.stringify({ok:true,data}),{status:200,headers:{'Content-Type':'application/json'}})}));
  await act(async()=>{await import('../src/main');await new Promise(resolve=>setTimeout(resolve,30))});
  expect(document.querySelector('h1')?.textContent).toBe('Mina');expect(document.querySelector('.site-navbar')?.textContent).toContain('Blog');expect(document.querySelector('.site-navbar')?.textContent).toContain('Projects');expect(document.querySelector('.public-services')).toBeNull();expect(document.querySelector('.scroll-cue')).toBeNull();expect(document.querySelector('.about-website')).not.toBeNull();expect(document.querySelector('.about-website')?.textContent).toContain('1,234');
  expect(document.querySelector('.about-website')?.textContent).toContain('Not configured');
  await act(async()=>{document.querySelector<HTMLButtonElement>('[aria-label="Choose language"]')?.click()});
  const simplified=[...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')].find(button=>button.textContent?.includes('简体中文'));
  expect(simplified).toBeDefined();await act(async()=>{simplified?.click()});
  expect(document.querySelector('.site-navbar')?.textContent).toContain('博客');expect(document.querySelector('.site-navbar')?.textContent).toContain('项目');
  expect(document.querySelector('.contact')?.textContent).toBe('Email');expect(document.querySelector('.avatar')?.getAttribute('src')).toBe('/api/avatar');const avatar=document.querySelector('.avatar');avatar?.dispatchEvent(new Event('error'));expect(document.querySelector('.avatar-fallback')?.classList.contains('hidden')).toBe(false);
 });
 it('calculates uptime from the configured UTC launch date without inventing one',()=>{
  expect(calculateUptime(null,new Date('2026-12-29T12:34:00.000Z'))).toBeNull();
  expect(calculateUptime('2026-12-28',new Date('2026-12-29T12:34:00.000Z'))).toEqual({days:1,hours:12,minutes:34});
  expect(calculateUptime('2026-12-30',new Date('2026-12-29T12:34:00.000Z'))).toBeNull();
 });
 it('shows the admin login form when no valid session exists',async()=>{
  history.pushState({},'','/admin');document.body.innerHTML='<div id="root"></div>';
  installMatchMedia();
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({ok:false,error:'请先登录'}),{status:401,headers:{'Content-Type':'application/json'}})));
  await act(async()=>{await import('../src/main');await new Promise(resolve=>setTimeout(resolve,10))});
  expect(document.body.textContent).toContain('Administrator password');expect(document.querySelector('input[type=password]')).not.toBeNull();
  await act(async()=>{document.querySelector<HTMLButtonElement>('[aria-label="Choose language"]')?.click()});
  const simplified=[...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')].find(button=>button.textContent?.includes('简体中文'));
  expect(simplified).toBeDefined();
  await act(async()=>{simplified?.click()});
  expect(document.body.textContent).toContain('管理员密码');expect(localStorage.getItem('locale')).toBe('zh-CN');history.pushState({},'','/');
 });
 it('sends both Blog and Projects navigation links to routes handled by the 404 fallback',async()=>{
  document.body.innerHTML='<div id="root"></div>';installMatchMedia();const root=createRoot(document.querySelector('#root')!);await act(async()=>root.render(<NotFound/>));expect(document.querySelector('.not-found-card h1')).not.toBeNull();expect(document.querySelector('.site-navbar a[href="/blog"]')).not.toBeNull();expect(document.querySelector('.site-navbar a[href="/projects"]')).not.toBeNull();await act(async()=>root.unmount());
 });
 it('renders network services as a vertical list and makes only configured URLs clickable',async()=>{
  document.body.innerHTML='<div id="root"></div>';const {PublicNetworkServices}=await import('../src/components/PublicNetworkServices');const {setLocale}=await import('../src/i18n');setLocale('en');
  const root=createRoot(document.querySelector('#root')!);await act(async()=>root.render(<PublicNetworkServices services={[{id:'one',name:'Service One',description:'A description',icon:null,url:'https://service.example',order:1},{id:'two',name:'Service Two',description:'',icon:null,url:null,order:0}]}/>));
  const rows=[...document.querySelectorAll('.public-service-row')];expect(rows).toHaveLength(2);expect(rows[0].textContent).toContain('Service Two');expect(rows[0].tagName).toBe('ARTICLE');expect(rows[1].tagName).toBe('A');expect(rows[1].getAttribute('rel')).toBe('noopener noreferrer');expect(rows[1].getAttribute('target')).toBe('_blank');expect(document.querySelectorAll('.public-service-icon svg')).toHaveLength(2);await act(async()=>root.unmount());
 });
 it('places public network services after all profile content and keeps service rows in natural flow',async()=>{
  document.body.innerHTML='<div id="root"></div>';installMatchMedia();vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{const path=String(input);const data=path.endsWith('/api/profile')?{name:'Mina'}:path.endsWith('/api/contacts')?[{id:'mail',name:'Email',icon:'email',url:'mailto:hello@example.com',order:0,enabled:true}]:path.endsWith('/api/services')?[{id:'one',name:'Service One',description:'A description',icon:null,url:null,order:0}]:path.endsWith('/api/stats')?{visitCount:0}:{title:'Mina',description:'Hello',displayName:'Mina',defaultTheme:'system',showAboutWebsite:false,launchDate:null};return new Response(JSON.stringify({ok:true,data}),{status:200,headers:{'Content-Type':'application/json'}})}));
  const {Home}=await import('../src/pages/Home'),root=createRoot(document.querySelector('#root')!);await act(async()=>{root.render(<Home/>);await new Promise(resolve=>setTimeout(resolve,0))});
  const profile=document.querySelector('.profile-card'),services=document.querySelector('.public-services'),position=profile&&services?profile.compareDocumentPosition(services):0;expect(Boolean(position&Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);expect(document.querySelector('.about-website')).toBeNull();expect(document.querySelector('.public-services-list')?.children).toHaveLength(1);expect(document.querySelector('.public-services')?.getAttribute('style')).toBeNull();await act(async()=>root.unmount());
 });
 it('opens the service icon file picker through the same label input used for avatar uploads',async()=>{
  document.body.innerHTML='<div id="root"></div>';vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({ok:true,data:[{id:'matrix',name:'Matrix',description:'Chat',icon:null,url:'https://matrix.org',order:0}]}),{status:200,headers:{'Content-Type':'application/json'}})));
  const root=createRoot(document.querySelector('#root')!);
  await act(async()=>{root.render(<PublicNetworkServicesManager/>);await new Promise(resolve=>setTimeout(resolve,0))});
  const label=document.querySelector<HTMLLabelElement>('.service-icon-upload'),input=label?.querySelector<HTMLInputElement>('input[type=file]');expect(label).not.toBeNull();expect(input?.disabled).toBe(false);expect(input?.accept).toContain('image/png');await act(async()=>root.unmount());
 });
 it('switches admin sections without losing unsaved profile edits',async()=>{
  document.body.innerHTML='<div id="root"></div>';installMatchMedia();const {setLocale}=await import('../src/i18n');setLocale('en');vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{const path=String(input);const data=path.endsWith('/api/admin/session')?{csrf:'test-token'}:path.endsWith('/api/admin/profile')?{name:'Mina',bio:''}:path.endsWith('/api/admin/contacts')||path.endsWith('/api/admin/services')?[]:{title:'Mina',description:'',displayName:'Mina',defaultTheme:'system',showAboutWebsite:true,launchDate:null};return new Response(JSON.stringify({ok:true,data}),{status:200,headers:{'Content-Type':'application/json'}})}));
  const root=createRoot(document.querySelector('#root')!);await act(async()=>{root.render(<Admin/>);await new Promise(resolve=>setTimeout(resolve,0))});
  const profileNav=document.querySelector<HTMLButtonElement>('.side-link[aria-current="page"]');expect(profileNav).not.toBeNull();expect(document.querySelector('#overview')?.hasAttribute('hidden')).toBe(false);await act(async()=>document.querySelectorAll<HTMLButtonElement>('.side-link')[1]?.click());expect(document.querySelector('#overview')?.hasAttribute('hidden')).toBe(true);
  const input=document.querySelector<HTMLInputElement>('#profile input');expect(input).not.toBeNull();await act(async()=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;setter?.call(input,'Unsaved name');input?.dispatchEvent(new Event('input',{bubbles:true}));input?.dispatchEvent(new Event('change',{bubbles:true}))});
  await act(async()=>document.querySelectorAll<HTMLButtonElement>('.side-link')[0]?.click());await act(async()=>document.querySelectorAll<HTMLButtonElement>('.side-link')[1]?.click());expect(document.querySelector<HTMLInputElement>('#profile input')?.value).toBe('Unsaved name');await act(async()=>root.unmount());
 });
 it('provides About Website visibility and launch-date controls in the admin sidebar',async()=>{
  document.body.innerHTML='<div id="root"></div>';installMatchMedia();const {setLocale}=await import('../src/i18n');setLocale('en');vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{const path=String(input);const data=path.endsWith('/api/admin/session')?{csrf:'test-token'}:path.endsWith('/api/admin/profile')?{name:'Mina',bio:''}:path.endsWith('/api/admin/contacts')||path.endsWith('/api/admin/services')?[]:{title:'Mina',description:'',displayName:'Mina',defaultTheme:'system',showAboutWebsite:true,launchDate:null};return new Response(JSON.stringify({ok:true,data}),{status:200,headers:{'Content-Type':'application/json'}})}));
  const root=createRoot(document.querySelector('#root')!);await act(async()=>{root.render(<Admin/>);await new Promise(resolve=>setTimeout(resolve,0))});const aboutButton=document.querySelectorAll<HTMLButtonElement>('.side-link').item(5);expect(aboutButton).not.toBeNull();await act(async()=>aboutButton.click());expect(document.querySelector('#about-settings')?.hasAttribute('hidden')).toBe(false);expect(document.querySelector<HTMLInputElement>('#about-settings input[type=checkbox]')?.checked).toBe(true);expect(document.querySelector<HTMLInputElement>('#about-settings input[type=date]')?.value).toBe('');await act(async()=>root.unmount());
 });
});
