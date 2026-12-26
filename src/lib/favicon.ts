export function refreshFavicon(){
  const link=document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if(link){
    link.onerror=()=>{link.onerror=null;link.href='/favicon.svg'};
    link.href=`/api/favicon?v=${Date.now()}`;
  }
}
