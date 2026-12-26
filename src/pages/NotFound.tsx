import {UtilityBar} from '../components/UtilityBar';
import {useTranslation} from '../i18n';
import {useEffect} from 'react';
import {UtilityBar} from '../components/UtilityBar';
import {useTranslation} from '../i18n';

export function NotFound(){const {t,locale}=useTranslation();useEffect(()=>{document.title=t('notFound.title')},[locale,t]);return <main className="not-found"><UtilityBar/><section className="not-found-card"><h1>{t('notFound.title')}</h1><p>{t('notFound.body')}</p><a className="primary" href="/">{t('notFound.home')}</a></section></main>}
