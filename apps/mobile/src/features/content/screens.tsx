import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Page, Heading, Section, State, RowLink, Field, Chip, Action, Consent, s } from '@/components/ui/shop';
import { CONSENT_REQUIRED, ConsentText } from '@/lib/consent';
import { theme } from '@/theme/tokens';
import { Button } from '@/components/ui/button';
import { RichText } from '@/components/ui/rich-text';
import { api } from '@/lib/api/client';
import type { Article, Settings, RichBlock, Review } from '@/lib/api/types';
import { useAuth } from '@/features/auth';
import { phoneChars, validateEnquiry } from '@/lib/validation';

function useSettings(){return useQuery({queryKey:['settings'],queryFn:()=>api<Settings>('settings')});}
export function HelpScreen() {
  const query=useQuery({queryKey:['faqs'],queryFn:()=>api<{_id:string;question:string;answer:string|RichBlock[]}[]>('faqs')});
  const [open,setOpen]=useState<string|null>(null);
  return <Page><Heading title="How can we help?"/><RowLink title="Contact our team" detail="Product questions, orders, bulk buying and gifting" onPress={()=>router.push('/contact')}/><RowLink title="Track an order" onPress={()=>router.push('/orders')}/><State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>{query.data?.map(faq=><View key={faq._id} style={{gap:8}}><RowLink title={`${open===faq._id?'−':'+'} ${faq.question}`} onPress={()=>setOpen(open===faq._id?null:faq._id)}/>{open===faq._id&&(typeof faq.answer==='string'?<Text style={s.text}>{faq.answer}</Text>:<RichText blocks={faq.answer}/>)}</View>)}{query.data&&!query.data.length&&<State empty="Have a question? Our team is happy to help."/>}</Page>;
}
type Icon = keyof typeof Ionicons.glyphMap;
type Channel = [icon: Icon, title: string, value: string, url: string];
const open=(url:string)=>void Linking.openURL(url).catch(()=>{});
function InfoIcon({icon,size=42}:{icon:Icon;size?:number}) {
  return <View style={[styles.iconCircle,{width:size,height:size,borderRadius:size/2}]}><Ionicons name={icon} size={size*.48} color={theme.colors.primary}/></View>;
}
export function ContactScreen() {
  const params=useLocalSearchParams<{topic?:string;product?:string;order?:string}>();const {session}=useAuth();const settings=useSettings();const info=settings.data;
  const [name,setName]=useState(session?.user.user_metadata.full_name??'');const [email,setEmail]=useState(session?.user.email??'');const [phone,setPhone]=useState('');const [topic,setTopic]=useState(params.topic??'Product question');const [message,setMessage]=useState(params.product?`Product: ${params.product}. `:params.order?`Order: ${params.order}. `:'');const [success,setSuccess]=useState('');const [errors,setErrors]=useState<Record<string,string>>({});const [consent,setConsent]=useState(false);
  const channels:Channel[]=[
    ...(info?.phoneNumbers??[]).map((n,i):Channel=>['call-outline',i?'Or call':'Call us',n,`tel:${n.replace(/[^+\d]/g,'')}`]),
    ...(info?.whatsappNumber?[['logo-whatsapp','WhatsApp',info.whatsappNumber,`https://wa.me/${info.whatsappNumber.replace(/\D/g,'')}`] satisfies Channel]:[]),
    ...(info?.supportEmail?[['mail-outline','Email us',info.supportEmail,`mailto:${info.supportEmail}`] satisfies Channel]:[]),
  ];
  const address=info?.address?.split('\n').map(l=>l.trim().replace(/,$/,'')).filter(Boolean).join(', ');
  return <Page>
    <Heading title="Get in touch" subtitle="Questions about a product, an order or buying in bulk? We would love to hear from you."/>
    <View style={styles.banner}>
      <View style={[styles.iconCircle,{width:52,height:52,borderRadius:26,backgroundColor:theme.colors.goldLight}]}><Ionicons name="headset-outline" size={26} color={theme.colors.primaryDeep}/></View>
      <View style={{flex:1,gap:4}}><Text style={[s.eyebrow,{color:theme.colors.goldLight}]}>Customer care</Text><Text style={[s.heading,{color:theme.colors.onPrimary}]}>We are happy to help</Text>
        {info?.businessHours&&<Text style={[s.muted,{color:theme.colors.primarySoft}]}>Open {info.businessHours}</Text>}</View>
    </View>
    <State loading={settings.isPending} error={settings.error} retry={()=>void settings.refetch()}/>
    {!!channels.length&&<View style={styles.group}><Section title="Talk to us"/><View style={[s.card,{paddingVertical:4,gap:0}]}>
      {channels.map(([icon,title,value,url],i)=><Pressable key={url} accessibilityRole="button" accessibilityLabel={`${title}: ${value}`} onPress={()=>open(url)} style={({pressed})=>[styles.contactRow,i<channels.length-1&&styles.divider,pressed&&{opacity:.6}]}>
        <InfoIcon icon={icon}/><View style={{flex:1,gap:2}}><Text style={s.muted}>{title}</Text><Text numberOfLines={1} style={s.strong}>{value}</Text></View>
        <Ionicons name="arrow-forward-circle-outline" size={22} color={theme.colors.accent}/></Pressable>)}
    </View></View>}
    {address&&<View style={styles.group}><Section title="Visit us"/><View style={[s.card,{gap:18,padding:18}]}>
      <View style={styles.infoRow}><InfoIcon icon="location-outline"/><View style={{flex:1,gap:2}}><Text style={s.strong}>Sanjay Kohlu Wale India Private Limited</Text><Text style={s.text}>{address}</Text></View></View>
      {info?.businessHours&&<View style={styles.infoRow}><InfoIcon icon="time-outline"/><View style={{flex:1,gap:2}}><Text style={s.strong}>Business hours</Text><Text style={s.text}>{info.businessHours}</Text></View></View>}
      <Button label="Get directions" variant="outline" icon="navigate-outline" onPress={()=>open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`)}/>
    </View></View>}
    <View style={styles.group}><Section title="Send us a message"/>
      {success?<View style={[s.card,{alignItems:'center',gap:14,padding:24}]}><View style={[styles.iconCircle,{width:72,height:72,borderRadius:36,backgroundColor:theme.colors.accentSoft}]}><Ionicons name="checkmark-done" size={34} color={theme.colors.accent}/></View>
        <Text style={s.heading}>Message sent</Text><Text accessibilityLiveRegion="polite" style={[s.muted,{textAlign:'center'}]}>{success}</Text><Button label="Send another message" variant="outline" onPress={()=>{setSuccess('');setMessage('');}}/></View>
      :<View style={[s.card,{gap:16,padding:18}]}>
        <Text style={s.muted}>Fill in the form and our team will get back to you.</Text>
        <Field label="Your name" icon="person-outline" value={name} onChangeText={setName} error={errors.name} maxLength={100} autoComplete="name"/>
        <Field label="Email address" icon="mail-outline" value={email} onChangeText={setEmail} error={errors.email} maxLength={254} keyboardType="email-address" autoCapitalize="none" autoComplete="email"/>
        <Field label="Phone (optional)" icon="call-outline" value={phone} onChangeText={v=>setPhone(phoneChars(v))} error={errors.phone} maxLength={20} keyboardType="phone-pad" autoComplete="tel"/>
        <View style={{gap:10}}><Text style={s.strong}>What is it about?</Text><View style={s.wrap}>{['Product question','Bulk & wholesale','Gifting','Order help','Other enquiry'].map(t=><Chip key={t} text={t} selected={topic===t} onPress={()=>setTopic(t)}/>)}</View></View>
        <Field label="Your message" value={message} onChangeText={setMessage} error={errors.message} multiline maxLength={3000}/>
        <Consent checked={consent} error={errors.consent} onChange={value=>{setConsent(value);setErrors(current=>({...current,consent:''}));}}><ConsentText purpose="reply to my message"/></Consent>
        <Action label="Send message" icon="paper-plane-outline" run={async()=>{const invalid:Record<string,string>={...validateEnquiry({name,email,phone,message})};if(!consent)invalid.consent=CONSENT_REQUIRED;setErrors(invalid);if(Object.keys(invalid).length)throw new Error('Please check the highlighted fields.');const result=await api<{status:string;message:string;errors?:Record<string,string>}>('enquiries',{name,email,phone,topic,message,consent});if(result.status!=='success'){setErrors(result.errors??{});throw new Error(result.message);}setSuccess(result.message);}}/>
        <View style={styles.infoRow}><Ionicons name="shield-checkmark-outline" size={16} color={theme.colors.muted}/><Text style={[s.muted,{flex:1,fontSize:13}]}>We only use these details to reply to your enquiry.</Text></View>
      </View>}
    </View>
  </Page>;
}
const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: 24, backgroundColor: theme.colors.primary },
  group: { gap: 12 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.border },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  iconCircle: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primarySoft },
});
export function PoliciesScreen() {
  const query=useSettings();
  return <Page><Heading title="Policies & information"/><State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>{query.data?.policies.map(p=><RowLink key={p.slug} title={p.title} onPress={()=>router.push({pathname:'/pages/[slug]',params:{slug:p.slug}})}/>)}{query.data&&!query.data.policies.length&&<State empty="Please contact our team for policy information."/>}<RowLink title="Contact support" onPress={()=>router.push('/contact')}/></Page>;
}
export function BlogScreen() {
  const [page,setPage]=useState(1);const query=useQuery({queryKey:['posts',page],queryFn:()=>api<Article[]>(`posts?page=${page}`)});
  return <Page><Heading title="The journal" subtitle="Stories, ideas and knowledge from our kitchen."/><State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>{query.data?.map(post=><RowLink key={post._id} title={post.title} detail={post.excerpt} onPress={()=>router.push({pathname:'/blog/[slug]',params:{slug:post.slug}})}/>)}{query.data&&!query.data.length&&<State empty="There are no stories on this page yet."/>}<View style={s.row}><Button label="Previous" disabled={page===1} onPress={()=>setPage(p=>p-1)}/><Button label="Next" disabled={!query.data||query.data.length<12} onPress={()=>setPage(p=>p+1)}/></View></Page>;
}
export function ArticleScreen({blog=false}:{blog?:boolean}) {
  const {slug}=useLocalSearchParams<{slug:string}>();const query=useQuery({queryKey:[blog?'post':'page',slug],queryFn:()=>api<Article|null>(`${blog?'posts':'pages'}/${encodeURIComponent(slug)}`)});
  return <Page><State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>{query.data?<><Heading title={query.data.title} subtitle={query.data.excerpt}/><RichText blocks={query.data.body}/></>:!query.isPending&&!query.error&&<State empty="This page is not available yet."/>}<RowLink title="Explore the shop" onPress={()=>router.push('/shop')}/></Page>;
}
export function ReviewsScreen() {
  const {slug}=useLocalSearchParams<{slug:string}>();const {session}=useAuth();const [rating,setRating]=useState(5);const [body,setBody]=useState('');const [message,setMessage]=useState('');
  const query=useQuery({queryKey:['reviews',slug],queryFn:()=>api<Review[]>(`reviews/${encodeURIComponent(slug)}`)});
  return <Page><Heading title="Customer reviews" subtitle="Thoughts from customers who purchased this product."/><State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>
    {!!query.data?.length&&<Text style={s.heading}>{(query.data.reduce((sum,r)=>sum+r.rating,0)/query.data.length).toFixed(1)} / 5 · {query.data.length} reviews</Text>}
    {query.data?.map(review=><View key={review.id} style={s.card}><Text style={s.heading}>{review.rating} / 5</Text><Text style={s.text}>{review.body}</Text><Text style={s.muted}>{review.name} · Verified purchase</Text></View>)}{query.data&&!query.data.length&&<State empty="No reviews yet. Share your experience after your purchase."/>}
    {session?<View style={s.card}><Text style={s.heading}>Your experience</Text><Text style={s.muted}>You can review products purchased with this account. Submitting again updates your review.</Text><View style={s.wrap}>{[1,2,3,4,5].map(n=><Chip key={n} text={`${n} ★`} selected={rating===n} onPress={()=>setRating(n)}/>)}</View><Field label="Your review" value={body} onChangeText={setBody} multiline maxLength={2000}/><Action label="Submit review" run={async()=>{if(body.trim().length<10)throw new Error('Write at least 10 characters about your experience.');await api('reviews',{slug,rating,body:body.trim()});setBody('');setMessage('Thank you. Your review has been saved.');await query.refetch();}}/>{message&&<Text style={s.text}>{message}</Text>}</View>:<RowLink title="Sign in to write a review" onPress={()=>router.push('/login')}/>}
  </Page>;
}
