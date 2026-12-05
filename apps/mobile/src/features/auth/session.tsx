import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { type Session } from '@supabase/supabase-js';
import { env } from '@/config/env';
import { getSupabaseClient } from '@/lib/supabase/client';

const AuthContext = createContext<{session: Session | null; ready: boolean}>({session:null,ready:false});
export function AuthProvider({ children }: PropsWithChildren) {
  const [session,setSession]=useState<Session|null>(null); const [ready,setReady]=useState(!env.supabase);
  useEffect(()=>{
    if (!env.supabase) return;
    const client=getSupabaseClient(); let active=true;
    void client.auth.getSession().then(({data})=>{if(active){setSession(data.session);setReady(true);}}).catch(()=>{if(active)setReady(true);});
    const {data}=client.auth.onAuthStateChange((_event,next)=>{setSession(next);setReady(true);});
    return ()=>{active=false;data.subscription.unsubscribe();};
  },[]);
  return <AuthContext.Provider value={{session,ready}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
