import { useState } from 'react';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Page, Heading, State, Field, IconButton, RowLink, Stepper, s } from '@/components/ui/shop';
import { Button } from '@/components/ui/button';
import { money, type Cart } from '@/lib/api/types';
import { theme } from '@/theme/tokens';
import { useCart, useCartChange } from './hooks';

const line = (label: string, value: string, strong = false) =>
  <View key={label} style={s.row}><Text style={[strong ? s.heading : s.muted, { flex: 1 }]}>{label}</Text><Text style={strong ? s.heading : s.text}>{value}</Text></View>;

export function CartTotals({cart}:{cart:Cart}) {
  return <View style={s.card}>
    {line('Subtotal', money(cart.subtotalMinor))}{line('Delivery', cart.shippingMinor ? money(cart.shippingMinor) : 'Free')}
    {cart.deductions.map(d => line(d.name, `−${money(d.amountMinor)}`))}
    <View style={{height:1,backgroundColor:theme.colors.border}}/>{line('Total', money(cart.totalMinor), true)}<Text style={s.muted}>Inclusive of applicable taxes</Text>
  </View>;
}
export function CartScreen() {
  const [code,setCode]=useState('');const [coupon,setCoupon]=useState('');const query=useCart(coupon);const change=useCartChange();
  const cart=query.data;const count=cart?.items.reduce((sum,i)=>sum+i.quantity,0)??0;
  const blocked=query.isFetching||change.isPending||!!cart?.couponError||!!cart?.items.some(i=>!i.available);
  return <Page tab footer={!!cart?.items.length&&<View style={s.row}>
      <View><Text style={s.muted}>Total</Text><Text style={[s.price,{fontSize:22}]}>{money(cart.totalMinor)}</Text></View>
      <View style={{flex:1,maxWidth:220}}><Button label="Checkout" icon="lock-closed" disabled={blocked} onPress={()=>router.push({pathname:'/checkout',params:{coupon}})}/></View>
    </View>}>
    <Heading title="My cart" subtitle={count?`${count} ${count===1?'item':'items'}`:undefined}/>
    <State loading={query.isPending} error={query.error??change.error} retry={()=>void query.refetch()}/>
    {cart&&!cart.items.length&&<><State icon="bag-handle-outline" empty="Your cart is empty. Fill it with something good for your kitchen."/><Button label="Explore products" onPress={()=>router.push('/shop')}/></>}
    {cart?.items.map(item=><View key={item.sku} style={[s.card,{flexDirection:'row',gap:14}]}>
      <View style={{width:88,height:88,borderRadius:14,overflow:'hidden',backgroundColor:theme.colors.parchment,alignItems:'center',justifyContent:'center'}}>
        {item.product?.image?<Image source={item.product.image.src} accessibilityLabel={item.product.image.alt} contentFit="cover" style={{width:'100%',height:'100%'}}/>:<Ionicons name="leaf-outline" size={28} color={theme.colors.accent}/>}
      </View>
      <View style={{flex:1,gap:4}}>
        <View style={[s.row,{alignItems:'flex-start'}]}><Text numberOfLines={2} style={[s.strong,{flex:1}]}>{item.product?.name??'Unavailable product'}</Text>
          <IconButton icon="trash-outline" label="Remove" tone="clear" onPress={()=>change.mutate({action:'remove',sku:item.sku,coupon})}/></View>
        <Text style={s.muted}>{item.variant?.label??item.sku}</Text>
        {!item.available&&<Text style={s.error}>Unavailable — remove to continue</Text>}
        <View style={s.row}><Text style={s.price}>{money((item.variant?.price??0)*100*item.quantity)}</Text>
          <Stepper value={item.quantity} disabled={change.isPending} onChange={quantity=>change.mutate({action:'set',sku:item.sku,quantity,coupon})}/></View>
      </View>
    </View>)}
    {!!cart?.items.length&&<>
      <View style={s.card}>
        <View style={[s.row,{alignItems:'flex-end'}]}><View style={{flex:1}}><Field label="Offer code" icon="pricetag-outline" value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={40}/></View>
          <Button label={coupon?'Update':'Apply'} variant="secondary" disabled={!code.trim()} onPress={()=>setCoupon(code.trim().toUpperCase())}/></View>
        {coupon&&!cart.couponError&&<View style={s.row}><Text style={[s.strong,{color:theme.colors.accent}]}>{coupon} applied</Text><Text style={s.link} onPress={()=>{setCoupon('');setCode('');}}>Remove</Text></View>}
        {cart.couponError&&<Text style={s.error}>{cart.couponError}</Text>}
      </View>
      <CartTotals cart={cart}/>
    </>}
    <RowLink icon="storefront-outline" title="Continue shopping" onPress={()=>router.push('/shop')}/>
  </Page>;
}
