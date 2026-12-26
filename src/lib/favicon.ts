export function refreshFavicon(){
  const link=document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if(link)link.href=`/api/favicon?v=${Date.now()}`;
}
