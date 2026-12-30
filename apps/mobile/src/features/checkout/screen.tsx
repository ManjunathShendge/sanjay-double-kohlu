import { useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Text, View } from 'react-native';
import { Page, Heading, State, Action, RowLink, Chip, Consent, ConsentText, s } from '@/components/ui/shop';
import { CONSENT_REQUIRED } from '@/lib/consent';
import { AddressForm } from '@/components/ui/address-form';
import { useCart, CartTotals } from '@/features/cart';
import { useAuth } from '@/features/auth';
import { useProfile } from '@/features/customer';
import { rememberOrder } from '@/features/orders';
import { api, apiOrigin, shoppingKey } from '@/lib/api/client';
import { emptyCustomer, type Customer, money } from '@/lib/api/types';
import { validateCustomer } from '@/lib/validation';

export function CheckoutScreen() {
  const {coupon=''}=useLocalSearchParams<{coupon?:string}>();const cart=useCart(coupon);const {session}=useAuth();const profile=useProfile();
  const [customer,setCustomer]=useState<Customer>({...emptyCustomer,fullName:session?.user.user_metadata.full_name??'',email:session?.user.email??''});
  const [errors,setErrors]=useState<Partial<Record<keyof Customer,string>>>({});
  const [pendingOrder,setPendingOrder]=useState('');
  const [paymentMethod,setPaymentMethod]=useState<'online'|'cod'>('online');const cod=paymentMethod==='cod';
  const [consent,setConsent]=useState(false);const [consentError,setConsentError]=useState('');
  return <Page><Heading title="Checkout" subtitle="Delivery within India. Pay online through Razorpay or cash on delivery."/>
    <State loading={cart.isPending} error={cart.error} retry={()=>void cart.refetch()}/>
    {!session&&<RowLink title="Sign in for order history and saved addresses" detail="Or continue below as a guest" onPress={()=>router.push({pathname:'/login',params:{returnTo:'checkout'}})}/>}
    {pendingOrder&&<RowLink title="Check your latest payment status" detail="If you were charged, check this before paying again." onPress={()=>router.push({pathname:'/orders/[number]',params:{number:pendingOrder}})}/>}
    {cart.data&&!cart.data.items.length?<RowLink title="Your cart is empty — explore products" onPress={()=>router.replace('/shop')}/>:cart.data&&<>
      {!!profile.data?.addresses.length&&<View style={{gap:12}}><Text style={s.heading}>Use a saved address</Text>{profile.data.addresses.map(address=><RowLink key={address.id} title={`${address.fullName}${address.isDefault?' · Default':''}`} detail={`${address.addressLine1}, ${address.postalCode}`} onPress={()=>setCustomer(address)}/>)}</View>}
      <AddressForm value={customer} onChange={setCustomer} errors={errors}/>
      <Text style={s.heading}>Review your order</Text>{cart.data.items.map(i=><Text key={i.sku} style={s.text}>{i.quantity} × {i.product?.name??i.sku} · {i.variant?.label}{!i.available?' — unavailable':''}</Text>)}
      <CartTotals cart={cart.data}/>{cart.data.couponError&&<Text style={s.error}>{cart.data.couponError}</Text>}
      <Text style={s.heading}>Payment</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><Chip text="Pay online" selected={!cod} onPress={()=>setPaymentMethod('online')}/><Chip text="Cash on delivery" selected={cod} onPress={()=>setPaymentMethod('cod')}/></View>
      <Text style={s.muted}>{cod?'Pay in cash when your order arrives.':'UPI, card, net banking or wallet, through Razorpay.'}</Text>
      <Consent checked={consent} error={consentError} onChange={value=>{setConsent(value);setConsentError('');}}><ConsentText purpose="deliver this order and contact me about it"/></Consent>
      <Action label={cod?`Place order · ${money(cart.data.totalMinor)}`:`Pay ${money(cart.data.totalMinor)}`} disabled={cart.isFetching||!!cart.data.couponError||cart.data.items.some(i=>!i.available)} run={async()=>{
        const invalid=validateCustomer(customer);setErrors(invalid);
        if(Object.keys(invalid).length)throw new Error('Please check the highlighted details.');
        if(!consent){setConsentError(CONSENT_REQUIRED);throw new Error(CONSENT_REQUIRED);}
        const result=await api<{ok:boolean;message?:string;errors?:Partial<Record<keyof Customer,string>>;orderNumber:string;paymentMethod?:'online'|'cod';payment:unknown}>('checkout',{customer,couponCode:coupon,expectedTotalMinor:cart.data.totalMinor,paymentMethod,consent});
        if(!result.ok){setErrors(result.errors??{});await cart.refetch();throw new Error(result.message??'Please review your details.');}
        await rememberOrder(result.orderNumber,await shoppingKey());
        // A cash on delivery order is already confirmed: there is nothing to pay now.
        if(result.paymentMethod==='cod'){router.replace({pathname:'/orders/[number]',params:{number:result.orderNumber}});return;}
        setPendingOrder(result.orderNumber);
        const payload=encodeURIComponent(JSON.stringify({orderNumber:result.orderNumber,payment:result.payment}));
        await WebBrowser.openAuthSessionAsync(`${apiOrigin()}/mobile-payment#${payload}`,'sanjaykohlu://payment-return');
        router.replace({pathname:'/orders/[number]',params:{number:result.orderNumber}});
      }}/>
      <Text style={s.muted}>{cod?'Your order is confirmed straight away. Please keep the exact amount in cash ready for the delivery person.':'Payment opens in a secure browser. Return here to see the verified order status. Your order is confirmed only after payment is captured.'}</Text>
      <RowLink title="Shipping, returns and privacy" onPress={()=>router.push('/policies')}/>
    </>}
  </Page>;
}
