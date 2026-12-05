import { useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Text, View } from 'react-native';
import { Page, Heading, State, Action, RowLink, s } from '@/components/ui/shop';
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
  return <Page><Heading title="Checkout" subtitle="Delivery within India. Secure payment through Razorpay."/>
    <State loading={cart.isPending} error={cart.error} retry={()=>void cart.refetch()}/>
    {!session&&<RowLink title="Sign in for order history and saved addresses" detail="Or continue below as a guest" onPress={()=>router.push({pathname:'/login',params:{returnTo:'checkout'}})}/>}
    {pendingOrder&&<RowLink title="Check your latest payment status" detail="If you were charged, check this before paying again." onPress={()=>router.push({pathname:'/orders/[number]',params:{number:pendingOrder}})}/>}
    {cart.data&&!cart.data.items.length?<RowLink title="Your cart is empty — explore products" onPress={()=>router.replace('/shop')}/>:cart.data&&<>
      {!!profile.data?.addresses.length&&<View style={{gap:12}}><Text style={s.heading}>Use a saved address</Text>{profile.data.addresses.map(address=><RowLink key={address.id} title={`${address.fullName}${address.isDefault?' · Default':''}`} detail={`${address.addressLine1}, ${address.postalCode}`} onPress={()=>setCustomer(address)}/>)}</View>}
      <AddressForm value={customer} onChange={setCustomer} errors={errors}/>
      <Text style={s.heading}>Review your order</Text>{cart.data.items.map(i=><Text key={i.sku} style={s.text}>{i.quantity} × {i.product?.name??i.sku} · {i.variant?.label}{!i.available?' — unavailable':''}</Text>)}
      <CartTotals cart={cart.data}/>{cart.data.couponError&&<Text style={s.error}>{cart.data.couponError}</Text>}
      <Action label={`Pay ${money(cart.data.totalMinor)}`} disabled={cart.isFetching||!!cart.data.couponError||cart.data.items.some(i=>!i.available)} run={async()=>{
        const invalid=validateCustomer(customer);setErrors(invalid);
        if(Object.keys(invalid).length)throw new Error('Please check the highlighted details.');
        const result=await api<{ok:boolean;message?:string;errors?:Partial<Record<keyof Customer,string>>;orderNumber:string;payment:unknown}>('checkout',{customer,couponCode:coupon,expectedTotalMinor:cart.data.totalMinor});
        if(!result.ok){setErrors(result.errors??{});await cart.refetch();throw new Error(result.message??'Please review your details.');}
        setPendingOrder(result.orderNumber);
        await rememberOrder(result.orderNumber,await shoppingKey());
        const payload=encodeURIComponent(JSON.stringify({orderNumber:result.orderNumber,payment:result.payment}));
        await WebBrowser.openAuthSessionAsync(`${apiOrigin()}/mobile-payment#${payload}`,'sanjaykohlu://payment-return');
        router.replace({pathname:'/orders/[number]',params:{number:result.orderNumber}});
      }}/>
      <Text style={s.muted}>Payment opens in a secure browser. Return here to see the verified order status. Your order is confirmed only after payment is captured.</Text>
      <RowLink title="Shipping, returns and privacy" onPress={()=>router.push('/policies')}/>
    </>}
  </Page>;
}
