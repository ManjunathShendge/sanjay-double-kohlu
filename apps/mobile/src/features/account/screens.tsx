import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Page, Heading, Section, Field, RowLink, Action, State, s } from '@/components/ui/shop';
import { theme } from '@/theme/tokens';
import { AddressForm } from '@/components/ui/address-form';
import { Button } from '@/components/ui/button';
import { useAuth, SignInRequired } from '@/features/auth';
import { useProfile, useSaveProfile } from '@/features/customer';
import { ProductCard } from '@/features/catalog';
import { clearOrderKeys } from '@/features/orders';
import { getSupabaseClient } from '@/lib/supabase/client';
import { api, resetShoppingSession } from '@/lib/api/client';
import { type Product, type Customer, emptyCustomer } from '@/lib/api/types';
import { validateCustomer, type Errors } from '@/lib/validation';

const tiles=[['receipt-outline','Orders','/orders'],['heart-outline','Wishlist','/wishlist'],['location-outline','Addresses','/addresses']] as const;
export function AccountScreen() {
  const {session}=useAuth();const client=useQueryClient();const name:string=session?.user.user_metadata.full_name||'';
  return <Page tab><Heading title="Account"/>
    <View style={[s.card,{backgroundColor:theme.colors.primary,borderColor:theme.colors.primary,padding:20,flexDirection:'row',alignItems:'center',gap:16}]}>
      <View style={{width:60,height:60,borderRadius:30,backgroundColor:theme.colors.goldLight,alignItems:'center',justifyContent:'center'}}>
        {name?<Text style={[s.heading,{color:theme.colors.primaryDeep}]}>{name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase()}</Text>:<Ionicons name="person" size={28} color={theme.colors.primaryDeep}/>}
      </View>
      <View style={{flex:1,gap:2}}><Text style={[s.heading,{color:theme.colors.onPrimary}]}>{session?name||'Welcome back':'Make yourself at home'}</Text>
        <Text style={[s.muted,{color:theme.colors.goldLight}]} numberOfLines={1}>{session?.user.email??'Sign in to keep favourites and orders together.'}</Text></View>
    </View>
    {!session&&<Button label="Sign in / Create account" icon="log-in-outline" onPress={()=>router.push('/login')}/>}
    <View style={s.row}>{tiles.map(([icon,label,href])=><Pressable key={label} accessibilityRole="button" onPress={()=>router.push(href)} style={({pressed})=>[s.card,{flex:1,alignItems:'center',gap:8,paddingVertical:18,opacity:pressed?.7:1}]}>
      <Ionicons name={icon} size={24} color={theme.colors.primary}/><Text style={[s.strong,{fontSize:14}]}>{label}</Text></Pressable>)}</View>
    {session&&<View style={{gap:10}}><Section title="Your account"/>
      <RowLink icon="person-outline" title="Edit profile" onPress={()=>router.push('/profile')}/><RowLink icon="notifications-outline" title="Notifications" onPress={()=>router.push('/notifications')}/><RowLink icon="settings-outline" title="Account settings" onPress={()=>router.push('/settings')}/></View>}
    <View style={{gap:10}}><Section title="Help & information"/>
      <RowLink icon="help-circle-outline" title="Help & FAQs" onPress={()=>router.push('/help')}/><RowLink icon="call-outline" title="Contact us" onPress={()=>router.push('/contact')}/><RowLink icon="leaf-outline" title="Our story" onPress={()=>router.push({pathname:'/pages/[slug]',params:{slug:'our-story'}})}/><RowLink icon="book-outline" title="Journal" onPress={()=>router.push('/blog')}/><RowLink icon="document-text-outline" title="Policies" onPress={()=>router.push('/policies')}/></View>
    {session&&<Action label="Sign out" icon="log-out-outline" secondary run={async()=>{const {error}=await getSupabaseClient().auth.signOut();if(error)throw error;await Promise.all([resetShoppingSession(),clearOrderKeys()]);client.clear();router.replace('/account');}}/>}
  </Page>;
}
export function ProfileScreen() {return <SignInRequired><ProfileForm/></SignInRequired>;}
function ProfileForm() {
  const {session}=useAuth();const [name,setName]=useState(session?.user.user_metadata.full_name??'');const [message,setMessage]=useState('');
  return <Page><Heading title="Your profile"/><Field label="Full name" value={name} onChangeText={setName} maxLength={120}/><Text style={s.text}>{session?.user.email}</Text><Action label="Save profile" run={async()=>{if(!name.trim())throw new Error('Enter your name.');const {error}=await getSupabaseClient().auth.updateUser({data:{full_name:name.trim()}});if(error)throw error;setMessage('Your profile has been updated.');}}/>{message&&<Text style={s.text}>{message}</Text>}<RowLink title="Change password" onPress={()=>router.push('/forgot-password')}/></Page>;
}
export function AddressesScreen() {return <SignInRequired><AddressList/></SignInRequired>;}
function AddressList() {
  const profile=useProfile();const save=useSaveProfile();
  return <Page><Heading title="Saved addresses"/><State loading={profile.isPending} error={profile.error} retry={()=>void profile.refetch()}/>{profile.data?.addresses.map(address=><View key={address.id} style={s.card}><Text style={s.heading}>{address.fullName}{address.isDefault?' · Default':''}</Text><Text style={s.text}>{[address.addressLine1,address.city,address.postalCode].join(', ')}</Text><RowLink title="Edit address" onPress={()=>router.push({pathname:'/addresses/edit',params:{id:address.id}})}/>
    {!address.isDefault&&<Action label="Make default" secondary run={()=>save.mutateAsync({addresses:profile.data!.addresses.map(a=>({...a,isDefault:a.id===address.id}))})}/>}
    <Action label="Delete address" secondary run={async()=>{await new Promise<void>((resolve,reject)=>Alert.alert('Delete address?','This removes the saved address from your account.',[{text:'Cancel',style:'cancel',onPress:()=>resolve()},{text:'Delete',style:'destructive',onPress:()=>{void save.mutateAsync({addresses:profile.data!.addresses.filter(a=>a.id!==address.id)}).then(()=>resolve()).catch(reject);}}]));}}/>
  </View>)}{profile.data&&!profile.data.addresses.length&&<State empty="Save an address to make checkout faster."/>}<Button label="Add address" disabled={!profile.data||profile.data.addresses.length>=10} onPress={()=>router.push('/addresses/edit')}/></Page>;
}
export function AddressEditScreen() {return <SignInRequired><AddressEditor/></SignInRequired>;}
function AddressEditor() {
  const {id}=useLocalSearchParams<{id?:string}>();const profile=useProfile();
  if(!profile.data)return <Page><State loading={profile.isPending} error={profile.error} retry={()=>void profile.refetch()}/></Page>;
  const address=profile.data.addresses.find(a=>a.id===id);
  if(id&&!address)return <Page><State empty="This address no longer exists."/></Page>;
  return <AddressEditorForm initial={address??emptyCustomer} id={id}/>;
}
function AddressEditorForm({initial,id}:{initial:Customer;id?:string}) {
  const profile=useProfile();const save=useSaveProfile();const [value,setValue]=useState(initial);const [errors,setErrors]=useState<Errors<Customer>>({});
  return <Page><Heading title={id?'Edit address':'Add address'}/><AddressForm value={value} onChange={setValue} errors={errors}/><Action label="Save address" run={async()=>{
    const invalid=validateCustomer(value);setErrors(invalid);
    if(Object.keys(invalid).length)throw new Error('Please check the highlighted details.');
    const addresses=profile.data?.addresses??[];const address={...value,id:id??`address-${Date.now()}`,isDefault:addresses.find(a=>a.id===id)?.isDefault??addresses.length===0};
    await save.mutateAsync({addresses:id?addresses.map(a=>a.id===id?address:a):[...addresses,address]});router.back();
  }}/></Page>;
}
export function WishlistScreen() {
  const {session}=useAuth();const profile=useProfile();
  return <Page><Heading title="Your wishlist" subtitle="Keep the things you love close."/>{!session?<><State empty="Sign in to save products and access them across your devices."/><Button label="Sign in" onPress={()=>router.push('/login')}/></>:<><State loading={profile.isPending} error={profile.error} retry={()=>void profile.refetch()}/>{profile.data&&!profile.data.wishlist.length&&<><State empty="Found something you like? Save it here for later."/><Button label="Explore products" onPress={()=>router.push('/shop')}/></>}{profile.data?.wishlist.map(slug=><WishlistItem key={slug} slug={slug}/>)}</>}</Page>;
}
function WishlistItem({slug}:{slug:string}) {
  const query=useQuery({queryKey:['product',slug],queryFn:()=>api<{product:Product}>(`products/${encodeURIComponent(slug)}`)});const profile=useProfile();const save=useSaveProfile();
  return <View style={{gap:8}}><State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>{query.data&&<ProductCard product={query.data.product}/>}<Action label="Remove from wishlist" secondary run={()=>save.mutateAsync({wishlist:profile.data!.wishlist.filter(v=>v!==slug)})}/></View>;
}
export function SettingsScreen() {return <SignInRequired><SettingsForm/></SignInRequired>;}
function SettingsForm() {
  const profile=useProfile();const save=useSaveProfile();const client=useQueryClient();const [confirmation,setConfirmation]=useState('');
  return <Page><Heading title="Account settings"/><State loading={profile.isPending} error={profile.error} retry={()=>void profile.refetch()}/>
    {profile.data&&<View style={s.card}><View style={s.row}><Text style={[s.text,{flex:1}]}>Receive offers and product news</Text><Switch accessibilityLabel="Receive offers and product news" value={profile.data.marketingConsent} disabled={save.isPending} onValueChange={value=>save.mutate({marketingConsent:value})}/></View><Text style={s.muted}>Optional. You can change your preference at any time. Order updates remain available in Notifications.</Text><State error={save.error}/></View>}
    <RowLink title="Privacy and policies" onPress={()=>router.push('/policies')}/>
    <View style={s.card}><Text style={s.heading}>Delete account</Text><Text style={s.text}>Deletes your login, saved addresses, wishlist and reviews. Order records are retained where required for fulfilment and accounting. This cannot be undone.</Text><Field label="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} autoCapitalize="characters"/>
      <Action label="Permanently delete account" disabled={confirmation!=='DELETE'} run={async()=>{await api('account/delete',{confirmation});await getSupabaseClient().auth.signOut({scope:'local'});await Promise.all([resetShoppingSession(),clearOrderKeys()]);client.clear();router.replace('/account');}}/>
    </View>
  </Page>;
}
