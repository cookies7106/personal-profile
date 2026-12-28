import {afterEach,describe,it,expect,vi} from 'vitest';
import {act} from 'react';

function installMatchMedia(){
 const implementation=vi.fn(()=>({matches:false,addEventListener:vi.fn(),removeEventListener:vi.fn()} as unknown as MediaQueryList));
 Object.defineProperty(window,'matchMedia',{configurable:true,writable:true,value:implementation});
 vi.stubGlobal('matchMedia',implementation);
}

describe('frontend',()=>{
 afterEach(()=>{document.body.innerHTML='';localStorage.clear();Reflect.deleteProperty(window,'matchMedia');vi.unstubAllGlobals();vi.resetModules()});
 it('renders the profile, default avatar fallback and enabled contacts',async()=>{
  document.body.innerHTML='<div id="root"></div>';
  installMatchMedia();
  vi.stubGlobal('fetch',vi.fn(async(input:RequestInfo|URL)=>{const path=String(input);const data=path.endsWith('/api/profile')?{name:'Mina'}:path.endsWith('/api/contacts')?[{id:'mail',name:'Email',icon:'email',url:'mailto:hello@example.com',order:0,enabled:true}]:{title:'Mina 的主页',description:'保持联系',displayName:'Mina',defaultTheme:'system'};return new Response(JSON.stringify({ok:true,data}),{status:200,headers:{'Content-Type':'application/json'}})}));
  await import('../src/main');await new Promise(resolve=>setTimeout(resolve,30));
  expect(document.querySelector('h1')?.textContent).toBe('Mina');expect(document.querySelector('.site-navbar')?.textContent).toContain('Blog');expect(document.querySelector('.site-navbar')?.textContent).toContain('Projects');
  await act(async()=>{document.querySelector<HTMLButtonElement>('[aria-label="Choose language"]')?.click()});
  const simplified=[...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')].find(button=>button.textContent?.includes('简体中文'));
  expect(simplified).toBeDefined();await act(async()=>{simplified?.click()});
  expect(document.querySelector('.site-navbar')?.textContent).toContain('博客');expect(document.querySelector('.site-navbar')?.textContent).toContain('项目');
  expect(document.querySelector('.contact')?.textContent).toBe('Email');expect(document.querySelector('.avatar')?.getAttribute('src')).toBe('/api/avatar');const avatar=document.querySelector('.avatar');avatar?.dispatchEvent(new Event('error'));expect(document.querySelector('.avatar-fallback')?.classList.contains('hidden')).toBe(false);
 });
 it('shows the admin login form when no valid session exists',async()=>{
  history.pushState({},'','/admin');document.body.innerHTML='<div id="root"></div>';
  installMatchMedia();
  vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({ok:false,error:'请先登录'}),{status:401,headers:{'Content-Type':'application/json'}})));
  await import('../src/main');await new Promise(resolve=>setTimeout(resolve,10));
  expect(document.body.textContent).toContain('Administrator password');expect(document.querySelector('input[type=password]')).not.toBeNull();
  await act(async()=>{document.querySelector<HTMLButtonElement>('[aria-label="Choose language"]')?.click()});
  const simplified=[...document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')].find(button=>button.textContent?.includes('简体中文'));
  expect(simplified).toBeDefined();
  await act(async()=>{simplified?.click()});
  expect(document.body.textContent).toContain('管理员密码');expect(localStorage.getItem('locale')).toBe('zh-CN');history.pushState({},'','/');
 });
});
