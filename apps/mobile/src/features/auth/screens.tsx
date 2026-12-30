import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { Page, Heading, Field, Action, RowLink, State, Consent, s } from '@/components/ui/shop';
import { theme } from '@/theme/tokens';
import { env } from '@/config/env';
import { getSupabaseClient } from '@/lib/supabase/client';
import { isEmail, isStrongPassword } from '@/lib/validation';
import { CONSENT_REQUIRED, CONSENT_VERSION, ConsentText, consentMetadata } from '@/lib/consent';
import { useAuth } from './session';

const callback='sanjaykohlu://auth/callback';
const callbacks=new Map<string,Promise<void>>();
function finishAuth(url: string) {
  if (!callbacks.has(url)) callbacks.set(url,(async()=>{
    const parsed=new URL(url);
    if (parsed.protocol!=='sanjaykohlu:' || parsed.hostname!=='auth' || parsed.pathname!=='/callback') throw new Error('Invalid sign-in link.');
    const code=parsed.searchParams.get('code');
    if (!code) throw new Error(parsed.searchParams.get('error_description') || 'This sign-in link has expired. Request a new one.');
    const {error}=await getSupabaseClient().auth.exchangeCodeForSession(code);
    if(error)throw error;
  })());
  return callbacks.get(url)!;
}
const destination=(value: unknown)=>value==='checkout'?'/checkout':'/account';
/** Saves the consent on the account when it is missing or for older policies. */
async function rememberConsent() {
  const client=getSupabaseClient();const {data}=await client.auth.getUser();
  if(data.user&&data.user.user_metadata?.consent_version!==CONSENT_VERSION)await client.auth.updateUser({data:consentMetadata()});
}
export function AuthScreen({ mode='login' }: { mode?: 'login'|'register'|'forgot'|'reset' }) {
  const {returnTo}=useLocalSearchParams<{returnTo?:string}>();
  const [name,setName]=useState(''); const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [confirm,setConfirm]=useState(''); const [message,setMessage]=useState(''); const [errors,setErrors]=useState<Record<string,string>>({});
  const [consent,setConsent]=useState(false);const asksConsent=mode==='login'||mode==='register';
  const {session}=useAuth();
  const title={login:'Welcome back',register:'Create your account',forgot:'Forgot password?',reset:'Set a new password'}[mode];
  async function submit() {
    setMessage('');
    const creating=mode==='register'||mode==='reset'; const next:Record<string,string>={};
    if(mode==='register'&&!name.trim())next.name='Enter your name.';
    if(mode!=='reset'&&!isEmail(email))next.email='Enter a valid email address.';
    if(mode==='login'&&!password)next.password='Enter your password.';
    if(creating&&!isStrongPassword(password))next.password='Use 8–72 characters and mix capitals, numbers or symbols.';
    if(creating&&confirm!==password)next.confirm='The passwords do not match.';
    if(asksConsent&&!consent)next.consent=CONSENT_REQUIRED;
    setErrors(next); if(Object.keys(next).length)return;
    if(mode==='reset'&&!session)throw new Error('Open the password reset link from your email first.');
    const client=getSupabaseClient();
    const result=mode==='login'?await client.auth.signInWithPassword({email:email.trim(),password})
      :mode==='register'?await client.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim(),...consentMetadata()},emailRedirectTo:callback}})
      :mode==='forgot'?await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:`${callback}?next=reset-password`})
      :await client.auth.updateUser({password});
    if(result.error)throw result.error;
    if(mode==='login')await rememberConsent();
    if(mode==='forgot')setMessage('If an account exists, we have sent a password reset link. Open it on this device.');
    else if(mode==='register'&&!('data' in result&&result.data&&'session' in result.data&&result.data.session))setMessage('Check your email to confirm your account. Open the link on this device.');
    else router.replace(destination(returnTo));
  }
  const swap=(text:string,link:string,go:()=>void)=><Text style={[s.muted,{textAlign:'center'}]}>{text} <Text style={s.link} onPress={go}>{link}</Text></Text>;
  return <Page>
    <Image source={require('../../../assets/brand/logo.png')} accessibilityLabel="Sanjay Kohlu Wale India Private Limited" contentFit="contain" style={{width:72,height:72}}/>
    <Heading title={title} subtitle={mode==='forgot'?'Enter your email and we will send you a reset link.':'Your favourites, orders and everyday essentials, together.'}/>
    {!env.supabase?<State error={new Error('Sign in is currently unavailable. You can continue shopping as a guest.')}/>:<>
      <View style={{gap:14}}>
        {mode==='register'&&<Field label="Full name" icon="person-outline" error={errors.name} value={name} onChangeText={setName} autoComplete="name" maxLength={120}/>}
        {mode!=='reset'&&<Field label="Email address" icon="mail-outline" error={errors.email} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" maxLength={254}/>}
        {mode!=='forgot'&&<Field label={mode==='reset'?'New password':'Password'} icon="lock-closed-outline" error={errors.password} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={mode==='login'?'current-password':'new-password'} maxLength={72}/>}
        {(mode==='register'||mode==='reset')&&<Field label="Confirm password" icon="lock-closed-outline" error={errors.confirm} value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" maxLength={72}/>}
        {mode==='login'&&<Text style={[s.link,{alignSelf:'flex-end'}]} onPress={()=>router.push('/forgot-password')}>Forgot password?</Text>}
        {asksConsent&&<Consent checked={consent} error={errors.consent} onChange={value=>{setConsent(value);setErrors(current=>({...current,consent:''}));}}><ConsentText purpose="run my account and deliver my orders"/></Consent>}
      </View>
      <Action label={{login:'Sign in',register:'Create account',forgot:'Send reset link',reset:'Save password'}[mode]} run={submit}/>
      {message&&<Text accessibilityLiveRegion="polite" style={[s.text,{textAlign:'center'}]}>{message}</Text>}
      {(mode==='login'||mode==='register')&&<>
        <View style={[s.row,{gap:12}]}><View style={{flex:1,height:1,backgroundColor:theme.colors.border}}/><Text style={s.muted}>or continue with</Text><View style={{flex:1,height:1,backgroundColor:theme.colors.border}}/></View>
        <Action label="Google" icon="logo-google" secondary run={async()=>{
          if(!consent){setErrors(current=>({...current,consent:CONSENT_REQUIRED}));throw new Error(CONSENT_REQUIRED);}
          const {data,error}=await getSupabaseClient().auth.signInWithOAuth({provider:'google',options:{redirectTo:callback,skipBrowserRedirect:true}});
          if(error)throw error;
          const result=await WebBrowser.openAuthSessionAsync(data.url,callback);
          if(result.type==='success'){await finishAuth(result.url);await rememberConsent();router.replace(destination(returnTo));}
        }}/>
      </>}
    </>}
    {mode==='login'?swap('New here?','Create an account',()=>router.push({pathname:'/register',params:{returnTo}})):swap(mode==='register'?'Already have an account?':'Remembered it?','Sign in',()=>router.replace('/login'))}
    <RowLink icon="storefront-outline" title="Continue shopping as a guest" onPress={()=>router.replace('/shop')}/>
  </Page>;
}
export function AuthCallbackScreen() {
  const params=useLocalSearchParams<{code?:string;next?:string;error_description?:string}>(); const [error,setError]=useState<Error|null>(null);
  useEffect(()=>{
    const query=new URLSearchParams();if(params.code)query.set('code',params.code);if(params.error_description)query.set('error_description',params.error_description);
    void finishAuth(`${callback}?${query}`).then(()=>router.replace(params.next==='reset-password'?'/reset-password':'/account')).catch(setError);
  },[params.code,params.next,params.error_description]);
  return <Page><Heading title="Signing you in"/><State loading={!error} error={error}/>{error&&<RowLink title="Request a new link" onPress={()=>router.replace('/forgot-password')}/>}</Page>;
}
export function SignInRequired({children}: {children:React.ReactNode}) {
  const {session,ready}=useAuth();
  if(!ready)return <Page><State loading/></Page>;
  if(!session)return <Page><Heading title="Your account" subtitle="Sign in to access your saved details and orders."/><RowLink icon="log-in-outline" title="Sign in / Create account" onPress={()=>router.push('/login')}/></Page>;
  return children;
}
