import type {SimpleIcon} from 'simple-icons';
import {siGithub,siGitlab,siX,siMastodon,siBluesky,siReddit,siDiscord,siTelegram,siWhatsapp,siSignal,siFacebook,siInstagram,siLinkedin,siYoutube,siBilibili,siTiktok,siMatrix,siElement,siCodeberg,siStackoverflow,siHuggingface,siDocker,siNpm,siPypi,siSteam,siSpotify,siSoundcloud,siKofi,siPatreon,siPaypal} from 'simple-icons';
import {BookOpen,Globe2,Link as LinkIcon,Mail,Radio,Rss,type LucideIcon} from 'lucide-react';
import type {MessageKey} from '../i18n';

export type IconCategory='social'|'messaging'|'developer'|'other';
export interface ContactIconDefinition{id:string;labelKey:MessageKey;category:IconCategory;brand?:SimpleIcon;lucide?:LucideIcon}
export const contactIconRegistry:ContactIconDefinition[]=[
 {id:'github',labelKey:'icons.github',category:'social',brand:siGithub},{id:'gitlab',labelKey:'icons.gitlab',category:'social',brand:siGitlab},{id:'x',labelKey:'icons.x',category:'social',brand:siX},{id:'mastodon',labelKey:'icons.mastodon',category:'social',brand:siMastodon},{id:'bluesky',labelKey:'icons.bluesky',category:'social',brand:siBluesky},{id:'reddit',labelKey:'icons.reddit',category:'social',brand:siReddit},{id:'discord',labelKey:'icons.discord',category:'social',brand:siDiscord},{id:'facebook',labelKey:'icons.facebook',category:'social',brand:siFacebook},{id:'instagram',labelKey:'icons.instagram',category:'social',brand:siInstagram},{id:'linkedin',labelKey:'icons.linkedin',category:'social',brand:siLinkedin},{id:'youtube',labelKey:'icons.youtube',category:'social',brand:siYoutube},{id:'bilibili',labelKey:'icons.bilibili',category:'social',brand:siBilibili},{id:'tiktok',labelKey:'icons.tiktok',category:'social',brand:siTiktok},
 {id:'telegram',labelKey:'icons.telegram',category:'messaging',brand:siTelegram},{id:'whatsapp',labelKey:'icons.whatsapp',category:'messaging',brand:siWhatsapp},{id:'signal',labelKey:'icons.signal',category:'messaging',brand:siSignal},{id:'matrix',labelKey:'icons.matrix',category:'messaging',brand:siMatrix},{id:'element',labelKey:'icons.element',category:'messaging',brand:siElement},{id:'irc',labelKey:'icons.irc',category:'messaging',lucide:Radio},{id:'email',labelKey:'icons.email',category:'messaging',lucide:Mail},{id:'rss',labelKey:'icons.rss',category:'messaging',lucide:Rss},
 {id:'codeberg',labelKey:'icons.codeberg',category:'developer',brand:siCodeberg},{id:'stackoverflow',labelKey:'icons.stackoverflow',category:'developer',brand:siStackoverflow},{id:'huggingface',labelKey:'icons.huggingface',category:'developer',brand:siHuggingface},{id:'docker',labelKey:'icons.docker',category:'developer',brand:siDocker},{id:'npm',labelKey:'icons.npm',category:'developer',brand:siNpm},{id:'pypi',labelKey:'icons.pypi',category:'developer',brand:siPypi},
 {id:'website',labelKey:'icons.website',category:'other',lucide:Globe2},{id:'blog',labelKey:'icons.blog',category:'other',lucide:BookOpen},{id:'steam',labelKey:'icons.steam',category:'other',brand:siSteam},{id:'spotify',labelKey:'icons.spotify',category:'other',brand:siSpotify},{id:'soundcloud',labelKey:'icons.soundcloud',category:'other',brand:siSoundcloud},{id:'kofi',labelKey:'icons.kofi',category:'other',brand:siKofi},{id:'patreon',labelKey:'icons.patreon',category:'other',brand:siPatreon},{id:'paypal',labelKey:'icons.paypal',category:'other',brand:siPaypal},{id:'link',labelKey:'icons.link',category:'other',lucide:LinkIcon}
];
const aliases:Record<string,string>={twitter:'x','x / twitter':'x','generic':'link','generic-link':'link','matrix.org':'matrix','e-mail':'email'};
export function normalizeContactIcon(value:string){const key=value.trim().toLowerCase();return aliases[key]??key}
export function getContactIcon(value:string){const key=normalizeContactIcon(value);return contactIconRegistry.find(option=>option.id===key)??contactIconRegistry.find(option=>option.id==='link')!}
export function ContactIcon({name,size=20,className}:{name:string;size?:number;className?:string}){
  const icon=getContactIcon(name);
  if(icon.brand)return <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d={icon.brand.path}/></svg>;
  const Glyph=icon.lucide??LinkIcon;
  return <Glyph className={className} size={size} aria-hidden="true" focusable="false"/>;
}
