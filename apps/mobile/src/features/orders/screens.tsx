import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import { Page, Heading, State, RowLink, Action, Field, Consent, ConsentText, s } from '@/components/ui/shop';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api/client';
import { DELIVERY_STEPS, type Order, type OrderDetail, deliveryDate, money, label } from '@/lib/api/types';
import { useAuth } from '@/features/auth';
import { useCartChange } from '@/features/cart';
import { useProfile, useSaveProfile } from '@/features/customer';
import { CONSENT_REQUIRED } from '@/lib/consent';
import { orderKey, recentOrders, rememberOrder } from './storage';

export function OrdersScreen({notifications=false}:{notifications?:boolean}) {
  const {session}=useAuth();const [page,setPage]=useState(1);const profile=useProfile();const save=useSaveProfile();
  const query=useQuery({queryKey:[notifications?'notifications':'orders',session?.user.id,page],queryFn:({signal})=>api<Order[]>(`${notifications?'notifications':'orders'}?page=${page}`,undefined,{signal}),enabled:!!session,staleTime:0});
  const recent=useQuery({queryKey:['guest-orders'],queryFn:recentOrders,enabled:!session});
  return <Page><Heading title={notifications?'Your updates':'Your orders'} subtitle={notifications?'The latest status of your purchases.':'Track your orders or stock up on your favourites.'}/>
    {!session?<><RowLink title="Sign in to see all your orders" onPress={()=>router.push('/login')}/><Text style={s.heading}>Recent orders on this device</Text>{recent.data?.map(number=><RowLink key={number} title={number} onPress={()=>router.push({pathname:'/orders/[number]',params:{number}})}/>)}{!recent.data?.length&&<State empty="Orders placed on this device will appear here."/>}{!notifications&&<TrackOrder/>}</>:<>
      <State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>
      {notifications&&!!query.data?.length&&<Action label="Mark updates as read" secondary run={()=>save.mutateAsync({markNotificationsRead:true})}/>}
      {query.data?.map(order=><RowLink key={order.orderNumber} title={`${notifications&&new Date(order.updatedAt??order.createdAt).getTime()>new Date(profile.data?.notificationsReadAt??0).getTime()?'New · ':''}${order.orderNumber}`}
        detail={`${order.status!=='paid'?label(order.status):order.revisedOn&&order.fulfilment!=='delivered'?`Delayed, now ${deliveryDate(order.revisedOn)}`:label(order.fulfilment)} · ${money(order.totalMinor)} · ${new Date(order.createdAt).toLocaleDateString('en-IN')}`} onPress={()=>router.push({pathname:'/orders/[number]',params:{number:order.orderNumber}})}/>)}
      {query.data&&!query.data.length&&<State empty={notifications?'No updates yet. Your order updates will appear here.':'No orders on this page.'}/>}
      <View style={s.row}><Button label="Previous" disabled={page===1} onPress={()=>setPage(p=>p-1)} /><Button label="Next" disabled={!query.data||query.data.length<20} onPress={()=>setPage(p=>p+1)}/></View>
    </>}
  </Page>;
}
/** Opens a guest order placed elsewhere, from its number and the checkout email or phone. */
function TrackOrder() {
  const client=useQueryClient();const [orderNumber,setOrderNumber]=useState('');const [contact,setContact]=useState('');
  const [consent,setConsent]=useState(false);const [errors,setErrors]=useState<{orderNumber?:string;contact?:string;consent?:string}>({});
  return <View style={s.card}><Text style={s.heading}>Track an order</Text><Text style={s.muted}>Placed on another device or on the website? Enter its order number and the email or phone number given at checkout.</Text>
    <Field label="Order number" value={orderNumber} onChangeText={setOrderNumber} autoCapitalize="characters" autoCorrect={false} error={errors.orderNumber}/>
    <Field label="Email or phone number" value={contact} onChangeText={setContact} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" error={errors.contact}/>
    <Consent checked={consent} error={errors.consent} onChange={value=>{setConsent(value);setErrors(e=>({...e,consent:undefined}));}}><ConsentText purpose="find my order"/></Consent>
    <Action label="Track order" run={async()=>{
      if(!consent){setErrors({consent:CONSENT_REQUIRED});throw new Error(CONSENT_REQUIRED);}
      const result=await api<{ok:boolean;message?:string;errors?:typeof errors;orderNumber:string;orderKey:string}>('orders/lookup',{orderNumber,contact,consent});
      setErrors(result.errors??{});
      if(!result.ok)throw new Error(result.message??'Please check your details.');
      await rememberOrder(result.orderNumber,result.orderKey);await client.invalidateQueries({queryKey:['guest-orders']});
      router.push({pathname:'/orders/[number]',params:{number:result.orderNumber}});
    }}/>
  </View>;
}
export function OrderScreen() {
  const {number}=useLocalSearchParams<{number:string}>();const {session}=useAuth();const cart=useCartChange();const client=useQueryClient();
  const query=useQuery({queryKey:['order',session?.user.id,number],queryFn:async({signal})=>api<OrderDetail>(`orders/${encodeURIComponent(number)}`,undefined,{signal,orderKey:await orderKey(number)??undefined}),
    refetchInterval:query=>query.state.data?.status==='pending_payment'?5000:false,staleTime:0});
  const order=query.data;
  return <Page><Heading title={order?.status==='paid'?'Thank you for your order':'Order details'} subtitle={number}/><State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>{order&&<>
    <View style={s.card}><Text style={s.eyebrow}>{label(order.status)}</Text><Text style={s.heading}>{order.status==='paid'?label(order.fulfilment):order.status==='pending_payment'?'Awaiting payment confirmation':label(order.status)}</Text>
      {order.status==='paid'&&order.paymentMethod==='cod'&&<Text style={s.text}>{order.cashCollected?'Paid in cash on delivery.':`Cash on delivery: please keep ${money(order.totalMinor)} ready for the delivery person.`}</Text>}
      {order.status==='pending_payment'&&<Text style={s.text}>If you have paid, confirmation may take a moment. We will update this screen automatically. Do not pay again until you have checked the status.</Text>}
      <Button label="Refresh status" variant="secondary" onPress={()=>{void query.refetch();void client.invalidateQueries({queryKey:['cart']});}}/>
    </View>
    {order.status==='paid'&&<DeliveryProgress order={order}/>}
    {!!order.shipment.trackingNumber&&<View style={s.card}><Text style={s.heading}>{order.shipment.courier??'Shipment tracking'}</Text><Text selectable style={s.text}>{order.shipment.trackingNumber}</Text>{order.shipment.trackingUrl?.startsWith('https://')&&<Action label="Track shipment" run={()=>Linking.openURL(order.shipment.trackingUrl!)}/>}</View>}
    <Text style={s.heading}>Items</Text>{order.items.map(item=><View key={item.sku} style={s.card}><Text style={s.text}>{item.productName}</Text><Text style={s.muted}>{item.variantLabel} · Quantity {item.quantity}</Text><Text style={s.text}>{money(item.lineTotalMinor)}</Text>
      <Action label="Buy this again" secondary run={async()=>{await cart.mutateAsync({action:'add',sku:item.sku,quantity:item.quantity});router.push('/cart');}}/>
      {order.status==='paid'&&item.productSlug&&<RowLink title="Write a review" onPress={()=>router.push({pathname:'/reviews/[slug]',params:{slug:item.productSlug!}})}/>}
    </View>)}
    <View style={s.card}><Text style={s.heading}>Delivery address</Text><Text style={s.text}>{order.fullName}</Text><Text style={s.text}>{[order.address.addressLine1,order.address.addressLine2,order.address.city,order.address.state,order.address.postalCode].filter(Boolean).join(', ')}</Text></View>
    <View style={s.card}><View style={s.row}><Text style={s.text}>Subtotal</Text><Text style={s.text}>{money(order.subtotalMinor)}</Text></View><View style={s.row}><Text style={s.text}>Delivery</Text><Text style={s.text}>{money(order.shippingMinor)}</Text></View>{order.offers.map((offer,i)=><View key={i} style={s.row}><Text style={s.muted}>{offer.name}</Text><Text style={s.text}>−{money(offer.amountMinor)}</Text></View>)}<View style={s.row}><Text style={s.heading}>Total</Text><Text style={s.heading}>{money(order.totalMinor)}</Text></View></View>
    <RowLink title="Help with this order / return enquiry" onPress={()=>router.push({pathname:'/contact',params:{topic:'Order help',order:number}})}/><RowLink title="Continue shopping" onPress={()=>router.replace('/shop')}/>
  </>}</Page>;
}

/** Ordered, Packing, Packed, Out for delivery, Delivered, with the expected or revised date. */
function DeliveryProgress({order}:{order:OrderDetail}) {
  const current=DELIVERY_STEPS.indexOf(order.fulfilment as typeof DELIVERY_STEPS[number]);const d=order.delivery;const delivered=order.fulfilment==='delivered';
  return <View style={s.card}><Text style={s.heading}>Delivery progress</Text>
    {!delivered&&d?.revisedOn&&<Text accessibilityRole="alert" style={s.strong}>Delivery delayed. Now expected on {deliveryDate(d.revisedOn)}.</Text>}
    {!delivered&&!d?.revisedOn&&d?.expectedOn&&<Text style={s.text}>Expected delivery: {deliveryDate(d.expectedOn)}</Text>}
    {DELIVERY_STEPS.map((step,i)=><Text key={step} style={i===current?s.strong:s.text}>{i<=current?'●':'○'} {label(step)}</Text>)}
    {order.fulfilment==='out_for_delivery'&&d?.deliveryPerson&&<Text style={s.text}>With {d.deliveryPerson}</Text>}
    {order.fulfilment==='out_for_delivery'&&d?.deliveryPersonPhone&&<Action label={`Call ${d.deliveryPersonPhone}`} secondary run={()=>Linking.openURL(`tel:+91${d.deliveryPersonPhone}`)}/>}
  </View>;
}
