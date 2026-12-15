import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Page, Heading, Section, Rail, Field, Chip, IconButton, RowLink, Stepper, State, Action, s } from '@/components/ui/shop';
import { Button } from '@/components/ui/button';
import { api, openWebPage } from '@/lib/api/client';
import { type Catalog, type Product, type Settings, type RichBlock, type Variant, money } from '@/lib/api/types';
import { useHistory } from '@/lib/storage';
import { digitsOnly } from '@/lib/validation';
import { useProfile, useSaveProfile } from '@/features/customer';
import { useAuth } from '@/features/auth';
import { useCart, useCartChange } from '@/features/cart';
import { RichText, sanityImage } from '@/components/ui/rich-text';
import { theme } from '@/theme/tokens';
import { PRODUCT_PLACEHOLDER } from './placeholder';

const { colors: c, font: f } = theme;
const percentOff = (v?: Variant) => v?.mrp && v.mrp > v.price ? Math.round((1 - v.price / v.mrp) * 100) : 0;
const cheapest = (p: Product) => p.variants.filter(v => v.active).sort((a, b) => a.price - b.price)[0];

export function ProductCard({product, width}: {product:Product; width?:number}) {
  const variant=cheapest(product);const off=percentOff(variant);const cart=useCartChange();
  const open=()=>router.push({pathname:'/products/[slug]',params:{slug:product.slug}});
  return <Pressable accessibilityRole="button" accessibilityLabel={`View ${product.name}`} onPress={open} style={({pressed})=>[styles.card,width?{width}:styles.gridCard,pressed&&{opacity:.85}]}>
    <View style={styles.media}>
      <Image source={product.image?.src??PRODUCT_PLACEHOLDER} accessibilityLabel={product.image?.alt??product.name} contentFit="cover" transition={200} style={StyleSheet.absoluteFill}/>
      {off>0&&<Text style={s.badge}>{off}% OFF</Text>}
    </View>
    <View style={{padding:12,gap:4,flex:1}}>
      <Text numberOfLines={2} style={[s.strong,{fontSize:15}]}>{product.name}</Text>
      <Text numberOfLines={1} style={[s.muted,{fontSize:13}]}>{product.hindiName??variant?.label??'Currently unavailable'}</Text>
      <View style={[s.row,{marginTop:'auto',paddingTop:6}]}>
        <View>{variant&&<Text style={s.price}>{money(variant.price*100)}</Text>}{off>0&&<Text style={styles.mrp}>{money(variant!.mrp!*100)}</Text>}</View>
        {variant&&<Pressable accessibilityRole="button" accessibilityLabel={`Add ${product.name} to cart`} hitSlop={6} disabled={cart.isPending}
          onPress={()=>cart.mutate({action:'add',sku:variant.sku,quantity:1},{onError:open})} style={({pressed})=>[styles.add,(pressed||cart.isPending)&&{opacity:.6}]}>
          <Ionicons name={cart.isSuccess?'checkmark':'add'} size={20} color={c.onPrimary}/></Pressable>}
      </View>
    </View>
  </Pressable>;
}
export function ProductGrid({products}: {products:Product[]}) {
  return <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{products.map(p=><ProductCard key={p.id} product={p}/>)}</View>;
}
function useCatalog(params='') {return useQuery({queryKey:['catalog',params],queryFn:({signal})=>api<Catalog>(`catalog?${params}`,undefined,{signal})});}

const slides = [
  { image: require('../../../assets/brand/hero-oil-jar.jpg'), eyebrow: 'From our family to yours', title: 'Pure oils, pressed the traditional way', cta: 'Shop now', go: () => router.push('/shop') },
  { image: require('../../../assets/brand/gift-hamper.jpg'), eyebrow: 'Gifting & bulk orders', title: 'Hampers for every celebration', cta: 'Enquire now', go: () => router.push({pathname:'/contact',params:{topic:'Gifting'}}) },
];
export function HomeScreen() {
  const query=useCatalog(); const settings=useQuery({queryKey:['settings'],queryFn:()=>api<Settings>('settings')});
  const recent=useHistory('recent-products'); const cart=useCart(); const {width}=useWindowDimensions();
  const slideWidth=Math.min(width,780)-40; const [slide,setSlide]=useState(0);
  const products=query.data?.products??[]; const offers=products.filter(p=>percentOff(cheapest(p))>0);
  return <Page tab>
    <View style={s.row}>
      <Image source={require('../../../assets/brand/logo.png')} accessibilityLabel="Sanjay Kohlu Wale India Private Limited" contentFit="contain" style={{width:46,height:46}}/>
      <View style={{flex:1}}><Text style={s.eyebrow}>Sanjay Kohlu Wale India Private Limited</Text><Text style={[s.heading,{fontSize:20}]}>Pure Oils & Desi Ghee</Text></View>
      <IconButton icon="bag-handle-outline" label="Cart" badge={cart.data?.items.length} onPress={()=>router.push('/cart')}/>
    </View>
    <Pressable accessibilityRole="search" onPress={()=>router.push('/search')} style={styles.search}><Ionicons name="search" size={19} color={c.muted}/><Text style={s.muted}>Search mustard oil, ghee…</Text></Pressable>
    {settings.data?.announcement&&<View style={styles.announce}><Ionicons name="sparkles" size={16} color={c.accent}/><Text style={[s.muted,{color:c.accent,flex:1}]}>{settings.data.announcement}</Text></View>}
    <View style={{gap:10}}>
      <ScrollView horizontal pagingEnabled snapToInterval={slideWidth+12} decelerationRate="fast" showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12}}
        onMomentumScrollEnd={e=>setSlide(Math.round(e.nativeEvent.contentOffset.x/(slideWidth+12)))}>
        {slides.map(item=><Pressable key={item.title} onPress={item.go} style={[styles.hero,{width:slideWidth}]}>
          <Image source={item.image} contentFit="cover" style={StyleSheet.absoluteFill}/><View style={[StyleSheet.absoluteFill,{backgroundColor:'rgba(11,20,56,0.55)'}]}/>
          <Text style={[s.eyebrow,{color:c.goldLight}]}>{item.eyebrow}</Text>
          <Text style={[s.title,{color:c.onPrimary,fontSize:30,lineHeight:34,maxWidth:260}]}>{item.title}</Text>
          <View style={{alignSelf:'flex-start'}}><Button label={item.cta} variant="gold" compact icon="arrow-forward" onPress={item.go}/></View>
        </Pressable>)}
      </ScrollView>
      <View style={styles.dots}>{slides.map((_,i)=><View key={i} style={[styles.dot,i===slide&&{width:22,backgroundColor:c.primary}]}/>)}</View>
    </View>
    <State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>
    {!!query.data?.collections.length&&<><Section title="Shop by category" action="See all" onPress={()=>router.push('/shop')}/>
      <Rail gap={18}>{query.data.collections.map(col=><Pressable key={col.id} accessibilityRole="button" onPress={()=>router.push({pathname:'/shop',params:{collection:col.id}})} style={{width:76,alignItems:'center',gap:8}}>
        <View style={styles.category}>{col.image?<Image source={col.image.src} accessibilityLabel={col.image.alt} contentFit="cover" style={StyleSheet.absoluteFill}/>:<Ionicons name="water-outline" size={28} color={c.accent}/>}</View>
        <Text numberOfLines={2} style={[s.muted,{fontSize:12,lineHeight:16,textAlign:'center',color:c.text,fontFamily:f.medium}]}>{col.title}</Text>
      </Pressable>)}</Rail></>}
    {!!offers.length&&<><Section title="Offers for you" action="See all" onPress={()=>router.push('/shop')}/><Rail>{offers.slice(0,8).map(p=><ProductCard key={p.id} product={p} width={168}/>)}</Rail></>}
    <Pressable onPress={()=>void openWebPage('/pages/our-story')} style={styles.promo}>
      <View style={{flex:1,gap:8,padding:20}}><Text style={[s.eyebrow,{color:c.goldLight}]}>Our craft</Text><Text style={[s.heading,{color:c.onPrimary}]}>Cold-pressed in the wooden kohlu</Text><Text style={[s.link,{color:c.goldLight}]}>Read our story →</Text></View>
      <Image source={require('../../../assets/brand/oil-pour.jpg')} contentFit="cover" style={{width:120}}/>
    </Pressable>
    {!!products.length&&<><Section title="For your kitchen" action="View all" onPress={()=>router.push('/shop')}/><ProductGrid products={products.slice(0,6)}/></>}
    {!!recent.values.length&&<><Section title="Recently viewed"/><Rail>{recent.values.slice(0,6).map(slug=><RecentProduct key={slug} slug={slug}/>)}</Rail></>}
    <RowLink icon="business-outline" title="Buying for your business?" detail="Bulk, wholesale and gifting enquiries" onPress={()=>router.push({pathname:'/contact',params:{topic:'Bulk & wholesale'}})}/>
    <RowLink icon="book-outline" title="From the journal" detail="Recipes, care and kitchen wisdom" onPress={()=>router.push('/blog')}/>
  </Page>;
}
function RecentProduct({slug}:{slug:string}) {
  const query=useQuery({queryKey:['product',slug],queryFn:()=>api<{product:Product}>(`products/${encodeURIComponent(slug)}`)});
  return query.data?<ProductCard product={query.data.product} width={150}/>:null;
}
const sorts=[['featured','Featured'],['price-asc','Price: low to high'],['price-desc','Price: high to low'],['name','Name']] as const;
const prices=[['','Any price'],['under-1000','Under ₹1,000'],['1000-3000','₹1,000–3,000'],['over-3000','Above ₹3,000']] as const;
export function ShopScreen({search=false}:{search?:boolean}) {
  const params=useLocalSearchParams<{collection?:string}>();
  const [q,setQ]=useState(''); const [debounced,setDebounced]=useState(''); const [sort,setSort]=useState('featured');const [price,setPrice]=useState('');const [page,setPage]=useState(1);
  const recent=useHistory('recent-searches',8);
  useEffect(()=>{const timer=setTimeout(()=>{setDebounced(q);setPage(1);},300);return()=>clearTimeout(timer);},[q]);
  // The collection lives in the route so Home's collection links and the chips share one source of truth.
  const collection=params.collection??'';const setCollection=(value:string)=>router.setParams({collection:value});
  const [shown,setShown]=useState(collection);if(shown!==collection){setShown(collection);setPage(1);}
  const query=useCatalog(new URLSearchParams({q:debounced,collection,sort,price,page:String(page)}).toString());
  return <Page tab={!search}><Heading title={search?'Search':'Shop'} subtitle={search?undefined:'Cold-pressed oils, desi ghee and everyday essentials.'}/>
    <Field label="Search products" icon="search" value={q} onChangeText={setQ} autoFocus={search} returnKeyType="search" onSubmitEditing={()=>recent.remember(q)}/>
    {search&&!q&&!!recent.values.length&&<><Section title="Recent searches" action="Clear" onPress={recent.clear}/><View style={s.wrap}>{recent.values.map(v=><Chip key={v} text={v} onPress={()=>setQ(v)}/>)}</View></>}
    <View style={{gap:10}}>
      <Rail gap={8}><Chip text="All products" selected={!collection} onPress={()=>setCollection('')}/>{query.data?.collections.map(col=><Chip key={col.id} text={col.title} selected={collection===col.id} onPress={()=>setCollection(col.id)}/>)}</Rail>
      <Rail gap={8}>{sorts.map(([value,title])=><Chip key={value} text={title} selected={sort===value} onPress={()=>{setSort(value);setPage(1);}}/>)}{prices.map(([value,title])=><Chip key={title} text={title} selected={price===value} onPress={()=>{setPrice(value);setPage(1);}}/>)}</Rail>
    </View>
    <State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>
    {query.data&&<><Text accessibilityLiveRegion="polite" style={s.muted}>{query.data.total} products</Text><ProductGrid products={query.data.products}/>{!query.data.total&&<><State icon="search-outline" empty="No matches. Try another name or clear the filters."/><Button label="Clear filters" variant="outline" onPress={()=>{setQ('');setCollection('');setPrice('');}}/></>}
      {query.data.pages>1&&<View style={s.row}><Button label="Previous" variant="outline" compact icon="chevron-back" disabled={page<=1} onPress={()=>setPage(p=>p-1)}/><Text style={s.muted}>{page} / {query.data.pages}</Text><Button label="Next" variant="outline" compact disabled={page>=query.data.pages} onPress={()=>setPage(p=>p+1)}/></View>}</>}
  </Page>;
}
interface ProductResponse {product:Product;detail:{description?:RichBlock[];images?:{asset?:{_ref?:string};alt?:string}[];ingredients?:string;storageInstructions?:string;usageInstructions?:string;highlights?:string[]}|null;soldOut:string[];related:Product[]}
export function ProductScreen() {
  const {slug}=useLocalSearchParams<{slug:string}>(); const [sku,setSku]=useState('');const [quantity,setQuantity]=useState(1);const [pincode,setPincode]=useState('');const [delivery,setDelivery]=useState<{message:string;whatsapp:string|null}|null>(null);const [added,setAdded]=useState(false);
  const query=useQuery({queryKey:['product',slug],queryFn:({signal})=>api<ProductResponse>(`products/${encodeURIComponent(slug)}`,undefined,{signal})});
  const profile=useProfile();const save=useSaveProfile();const {session}=useAuth();const cart=useCartChange();const recent=useHistory('recent-products');
  const {width}=useWindowDimensions();const imageWidth=Math.min(width,780)-40;const [shot,setShot]=useState(0);
  const product=query.data?.product;const variants=product?.variants.filter(v=>v.active)??[];const variant=variants.find(v=>v.sku===sku)??variants[0];
  const soldOut=!!variant&&!!query.data?.soldOut.includes(variant.sku);const off=percentOff(variant);const saved=!!profile.data?.wishlist.includes(slug);
  const images=[product?.image?.src,...(query.data?.detail?.images?.slice(1).map(img=>sanityImage(img.asset?._ref))??[])].filter((v):v is string=>!!v);
  useEffect(()=>{if(product)recent.remember(product.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[product?.slug]);
  async function toggleWishlist() {
    if(!session){router.push('/login');return;}
    if(!profile.data)return;
    await save.mutateAsync({wishlist:saved?profile.data.wishlist.filter(v=>v!==slug):[...profile.data.wishlist,slug]});
  }
  return <Page footer={product&&<View style={[s.row,{alignItems:'flex-start'}]}>
      <IconButton icon={saved?'heart':'heart-outline'} label={saved?'Remove from wishlist':'Save to wishlist'} onPress={()=>{toggleWishlist().catch(e=>Alert.alert('Wishlist',e instanceof Error?e.message:'Please try again.'));}}/>
      <Action label={!variant?'Unavailable':soldOut?'Out of stock':`Add to cart · ${money(variant.price*100*quantity)}`} icon="bag-add-outline" disabled={!variant||soldOut||cart.isPending}
        run={async()=>{if(variant){await cart.mutateAsync({action:'add',sku:variant.sku,quantity});setAdded(true);}}}/>
    </View>}>
    <State loading={query.isPending} error={query.error} retry={()=>void query.refetch()}/>{product&&<>
    {!images.length&&<Image source={PRODUCT_PLACEHOLDER} accessibilityLabel={product.name} contentFit="cover" style={{width:imageWidth,aspectRatio:1,borderRadius:24,backgroundColor:c.parchment}}/>}
    {!!images.length&&<View style={{gap:10}}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e=>setShot(Math.round(e.nativeEvent.contentOffset.x/imageWidth))}>
        {images.map((uri,i)=><Image key={uri} source={uri} accessibilityLabel={i?product.name:product.image?.alt} contentFit="cover" transition={200} style={{width:imageWidth,aspectRatio:1,borderRadius:24,backgroundColor:c.parchment}}/>)}
      </ScrollView>
      {images.length>1&&<View style={styles.dots}>{images.map((uri,i)=><View key={uri} style={[styles.dot,i===shot&&{width:22,backgroundColor:c.primary}]}/>)}</View>}
    </View>}
    <View style={{gap:8}}>
      <Heading title={product.name} subtitle={product.hindiName??product.note}/>
      {variant&&<View style={[s.row,{justifyContent:'flex-start'}]}><Text style={[s.price,{fontSize:26}]}>{money(variant.price*100)}</Text>{off>0&&<><Text style={[styles.mrp,{fontSize:16}]}>{money(variant.mrp!*100)}</Text><Text style={[s.badge,{position:'relative',top:0,left:0}]}>{off}% OFF</Text></>}</View>}
      <Text style={s.muted}>Inclusive of all taxes. Delivery charges shown at checkout.</Text>
    </View>
    {variants.length>1&&<View style={{gap:12}}><Section title="Select pack size"/><View style={s.wrap}>{variants.map(v=><Chip key={v.sku} text={`${v.label}${query.data?.soldOut.includes(v.sku)?' · Sold out':''}`} selected={v.sku===variant?.sku} onPress={()=>{setSku(v.sku);setAdded(false);}}/>)}</View></View>}
    <View style={s.row}><Text style={s.strong}>Quantity</Text><Stepper value={quantity} onChange={setQuantity}/></View>
    {added&&<RowLink icon="checkmark-circle" title="Added to your cart" detail="View cart and checkout" onPress={()=>router.push('/cart')}/>}
    <View style={s.card}><Text style={s.strong}>Check delivery</Text><View style={[s.row,{alignItems:'flex-end'}]}><View style={{flex:1}}><Field label="Enter pincode" icon="location-outline" value={pincode} onChangeText={v=>{setPincode(digitsOnly(v));setDelivery(null);}} keyboardType="number-pad" maxLength={6}/></View>
      <View style={{width:110}}><Action label="Check" secondary disabled={pincode.length!==6} run={async()=>{
        // Checks this product, since some products go to fewer areas than others.
        const data=await api<{status:string;message?:string;estimate?:string|null;whatsapp?:string|null}>(`delivery?pincode=${encodeURIComponent(pincode)}&product=${encodeURIComponent(slug)}`);
        setDelivery(data.status==='available'?{message:`Delivery available${data.estimate?` · ${data.estimate}`:''}`,whatsapp:null}:{message:data.message??'Delivery unavailable',whatsapp:data.status==='unavailable'?data.whatsapp??null:null});
      }}/></View></View>{delivery&&<Text accessibilityLiveRegion="polite" style={s.text}>{delivery.message}</Text>}
      {delivery?.whatsapp&&<Action label="Contact us on WhatsApp" run={()=>Linking.openURL(`https://wa.me/${delivery.whatsapp}?text=${encodeURIComponent(`Hello, I would like to order ${product?.name??'this product'}. Can you deliver it to pincode ${pincode}?`)}`)}/>}</View>
    {!!query.data?.detail?.highlights?.length&&<View style={{gap:10}}>{query.data.detail.highlights.map(v=><View key={v} style={[s.row,{justifyContent:'flex-start',alignItems:'flex-start'}]}><Ionicons name="checkmark-circle" size={20} color={c.gold}/><Text style={[s.text,{flex:1}]}>{v}</Text></View>)}</View>}
    <RichText blocks={query.data?.detail?.description}/>
    {(['ingredients','usageInstructions','storageInstructions'] as const).map(key=>query.data?.detail?.[key]?<View key={key} style={s.card}><Text style={s.heading}>{{ingredients:'Ingredients',usageInstructions:'How to use',storageInstructions:'Storage'}[key]}</Text><Text style={s.text}>{query.data.detail[key]}</Text></View>:null)}
    <RowLink icon="star-outline" title="Ratings & reviews" onPress={()=>router.push({pathname:'/reviews/[slug]',params:{slug}})}/>
    <RowLink icon="chatbubble-ellipses-outline" title="Have a question about this product?" onPress={()=>router.push({pathname:'/contact',params:{product:product.name,topic:'Product question'}})}/>
    {!!query.data?.related.length&&<><Section title="You may also like"/><Rail>{query.data.related.map(p=><ProductCard key={p.id} product={p} width={168}/>)}</Rail></>}
  </>}</Page>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: theme.radius.card, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, overflow: 'hidden' },
  gridCard: { flexGrow: 1, flexBasis: '40%', maxWidth: '50%' },
  media: { aspectRatio: 1, backgroundColor: c.parchment, alignItems: 'center', justifyContent: 'center' },
  mrp: { fontSize: 12, color: c.muted, textDecorationLine: 'line-through', fontFamily: f.body },
  add: { width: 36, height: 36, borderRadius: 18, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 16, borderRadius: theme.radius.pill, backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border },
  announce: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: c.accentSoft, padding: 12, borderRadius: theme.radius.control },
  hero: { height: 210, borderRadius: 24, overflow: 'hidden', padding: 22, gap: 10, justifyContent: 'flex-end', backgroundColor: c.primary },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.border },
  category: { width: 72, height: 72, borderRadius: 36, overflow: 'hidden', backgroundColor: c.accentSoft, borderWidth: 2, borderColor: c.goldLight, alignItems: 'center', justifyContent: 'center' },
  promo: { flexDirection: 'row', borderRadius: 24, overflow: 'hidden', backgroundColor: c.primary, minHeight: 150 },
});
