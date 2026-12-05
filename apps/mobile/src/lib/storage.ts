import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

/** Public browsing history only; credentials and cart capabilities use SecureStore. */
export function useHistory(key: string, limit = 12) {
  const [values,setValues]=useState<string[]>([]);
  useEffect(()=>{let active=true;void AsyncStorage.getItem(key).then(raw=>{
    try{const parsed:unknown=JSON.parse(raw??'[]');if(active&&Array.isArray(parsed))setValues(parsed.filter((v):v is string=>typeof v==='string').slice(0,limit));}catch{/* Ignore corrupt browsing history. */}
  }).catch(()=>{});return()=>{active=false;};},[key,limit]);
  function remember(value:string){if(!value.trim())return;setValues(old=>{const next=[value.trim(),...old.filter(v=>v!==value.trim())].slice(0,limit);void AsyncStorage.setItem(key,JSON.stringify(next)).catch(()=>{});return next;});}
  function clear(){setValues([]);void AsyncStorage.removeItem(key).catch(()=>{});}
  return {values,remember,clear};
}
