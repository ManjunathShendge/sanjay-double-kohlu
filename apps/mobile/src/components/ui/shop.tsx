import { Ionicons } from '@expo/vector-icons';
import { type PropsWithChildren, type ReactNode, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '@/lib/api/client';
import type { Settings } from '@/lib/api/types';
import { theme } from '@/theme/tokens';
import { Button } from './button';

type Icon = keyof typeof Ionicons.glyphMap;
const { colors: c, font: f } = theme;

export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.background },
  content: { padding: 20, gap: 22, paddingBottom: 40, width: '100%', maxWidth: 780, alignSelf: 'center' },
  title: { fontSize: 34, lineHeight: 40, color: c.primary, fontFamily: f.displayBold },
  heading: { fontSize: 22, lineHeight: 28, color: c.primary, fontFamily: f.display },
  text: { fontSize: 16, lineHeight: 24, color: c.text, fontFamily: f.body },
  strong: { fontSize: 16, lineHeight: 22, color: c.text, fontFamily: f.semibold },
  muted: { fontSize: 14, lineHeight: 20, color: c.muted, fontFamily: f.body },
  price: { fontSize: 17, color: c.primary, fontFamily: f.semibold },
  eyebrow: { fontSize: 12, letterSpacing: 2, color: c.accent, textTransform: 'uppercase', fontFamily: f.semibold },
  card: { backgroundColor: c.surface, padding: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, borderRadius: theme.radius.card, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { flex: 1, minHeight: 52, fontSize: 16, color: c.text, fontFamily: f.body },
  error: { fontSize: 14, lineHeight: 20, color: c.error, fontFamily: f.medium },
  link: { color: c.accent, fontSize: 15, fontFamily: f.semibold },
  badge: { position: 'absolute', top: 10, left: 10, backgroundColor: c.error, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, color: c.onPrimary, fontSize: 11, fontFamily: f.semibold, overflow: 'hidden' },
});

/**
 * Scrolling screen. `tab` screens draw under no header, so they own the top inset; `footer` stays pinned above the home indicator.
 * Screens without a footer get the floating WhatsApp button, so it never covers a primary action.
 */
export function Page({ children, tab = false, footer }: PropsWithChildren<{ tab?: boolean; footer?: ReactNode }>) {
  return <SafeAreaView edges={tab ? ['top','left','right'] : ['left','right']} style={s.page}><KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[s.content, !footer && { paddingBottom: 110 }]}>{children}</ScrollView>
    {footer && <SafeAreaView edges={['bottom']} style={styles.footer}>{footer}</SafeAreaView>}
  </KeyboardAvoidingView>{!footer && <WhatsAppButton/>}</SafeAreaView>;
}
function WhatsAppButton() {
  const { data } = useQuery({ queryKey: ['settings'], queryFn: () => api<Settings>('settings') });
  // Falls back to the first store phone number until a dedicated WhatsApp number is set in the CMS.
  const digits = (data?.whatsappNumber ?? data?.phoneNumbers[0] ?? '').replace(/\D/g, '');
  const number = digits.length === 10 ? `91${digits}` : digits;
  if (number.length < 11) return null;
  return <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={styles.fabWrap}>
    <Pressable accessibilityRole="link" accessibilityLabel="Chat with us on WhatsApp" hitSlop={8} onPress={() => void Linking.openURL(`https://wa.me/${number}`).catch(() => {})}
      style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.94 }] }]}>
      <Ionicons name="logo-whatsapp" size={30} color={c.onPrimary}/>
    </Pressable>
  </SafeAreaView>;
}
export function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={{gap:6}}><Text accessibilityRole="header" style={s.title}>{title}</Text>{subtitle && <Text style={s.muted}>{subtitle}</Text>}</View>;
}
export function Section({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return <View style={s.row}><Text accessibilityRole="header" style={s.heading}>{title}</Text>{action && onPress && <Pressable hitSlop={10} onPress={onPress}><Text style={s.link}>{action}</Text></Pressable>}</View>;
}
/** Horizontal list that bleeds to the screen edges inside a Page. */
export function Rail({ children, gap = 12 }: PropsWithChildren<{ gap?: number }>) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginHorizontal:-20}} contentContainerStyle={{gap,paddingHorizontal:20}}>{children}</ScrollView>;
}
export function Field({ label, error, icon, ...props }: TextInputProps & { label: string; error?: string; icon?: Icon }) {
  const [focused,setFocused]=useState(false);
  return <View style={{gap:6}}>
    {!!props.value && <Text style={[s.muted,{fontSize:12,lineHeight:16,marginLeft:4}]}>{label}</Text>}
    <View style={[styles.field, props.multiline && { alignItems:'flex-start', paddingTop:6 }, { borderColor: error ? c.error : focused ? c.primary : c.border }]}>
      {icon && <Ionicons name={icon} size={19} color={focused ? c.primary : c.muted}/>}
      <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} {...props}
        style={[s.input, props.multiline && { minHeight:110, textAlignVertical:'top' }, props.style]}/>
    </View>
    {error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  </View>;
}
/** A tick box with its label beside it, for consent. The label can hold links. */
export function Consent({ checked, onChange, error, children }: PropsWithChildren<{ checked: boolean; onChange: (checked: boolean) => void; error?: string }>) {
  return <View style={{gap:6}}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked}} hitSlop={6} onPress={()=>onChange(!checked)} style={({pressed})=>[{flexDirection:'row',alignItems:'flex-start',gap:10},pressed&&{opacity:.7}]}>
      <Ionicons name={checked?'checkbox':'square-outline'} size={22} color={checked?c.primary:c.muted}/>{children}
    </Pressable>
    {!!error&&<Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
  </View>;
}
/** "I agree to the terms and privacy policy, and to …", with a link to the policies. */
export function ConsentText({ purpose }: { purpose: string }) {
  return <Text style={[s.muted,{flex:1}]}>I agree to the <Text style={s.link} onPress={()=>router.push('/policies')}>terms and privacy policy</Text>, and to my details being used to {purpose}.</Text>;
}
export function Chip({ text, selected, onPress }: { text: string; selected?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{selected}} onPress={onPress} style={({pressed})=>[styles.chip,selected&&{backgroundColor:c.primary,borderColor:c.primary},pressed&&{opacity:.7}]}>
    <Text style={{color:selected?c.onPrimary:c.text,fontSize:14,fontFamily:selected?f.semibold:f.medium}}>{text}</Text></Pressable>;
}
export function IconButton({ icon, label, onPress, badge, tone = 'surface' }: { icon: Icon; label: string; onPress: () => void; badge?: number; tone?: 'surface'|'clear' }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={({pressed})=>[styles.iconButton,tone==='clear'&&{backgroundColor:'transparent',borderWidth:0},pressed&&{opacity:.6}]}>
    <Ionicons name={icon} size={21} color={c.primary}/>{!!badge && <Text style={styles.dot}>{badge > 9 ? '9+' : badge}</Text>}
  </Pressable>;
}
export function RowLink({ title, detail, icon, onPress }: { title: string; detail?: string; icon?: Icon; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[s.card,s.row,{minHeight:60,paddingVertical:12,opacity:pressed?.65:1}]}>
    {icon && <View style={styles.rowIcon}><Ionicons name={icon} size={19} color={c.primary}/></View>}
    <View style={{flex:1,gap:2}}><Text style={s.strong}>{title}</Text>{detail && <Text style={s.muted} numberOfLines={2}>{detail}</Text>}</View>
    <Ionicons name="chevron-forward" size={18} color={c.muted}/></Pressable>;
}
export function Stepper({ value, onChange, disabled, max = 99 }: { value: number; onChange: (next: number) => void; disabled?: boolean; max?: number }) {
  const step=(icon:Icon,next:number,off:boolean)=><Pressable accessibilityRole="button" accessibilityLabel={icon==='remove'?'Decrease quantity':'Increase quantity'} disabled={disabled||off} hitSlop={6} onPress={()=>onChange(next)} style={[styles.step,(disabled||off)&&{opacity:.35}]}><Ionicons name={icon} size={16} color={c.primary}/></Pressable>;
  return <View style={styles.stepper}>{step('remove',value-1,value<=1)}<Text accessibilityLiveRegion="polite" style={[s.strong,{minWidth:22,textAlign:'center'}]}>{value}</Text>{step('add',value+1,value>=max)}</View>;
}
export function State({ loading, error, empty, icon = 'leaf-outline', retry }: { loading?: boolean; error?: unknown; empty?: string; icon?: Icon; retry?: () => void }) {
  if (loading) return <View style={{paddingVertical:40}}><ActivityIndicator color={c.primary}/></View>;
  if (error) return <View style={s.card}><Text accessibilityRole="alert" style={s.error}>{error instanceof Error ? error.message : 'Could not load this. Check your connection and try again.'}</Text>{retry && <Button label="Try again" variant="outline" compact onPress={retry}/>}</View>;
  if (empty) return <View style={{alignItems:'center',gap:14,paddingVertical:28}}><View style={styles.emptyIcon}><Ionicons name={icon} size={38} color={c.accent}/></View><Text style={[s.muted,{textAlign:'center',maxWidth:280}]}>{empty}</Text></View>;
  return null;
}
export function Action({ label, run, secondary = false, disabled = false, icon, variant }: { label: string; run: () => Promise<unknown>; secondary?: boolean; disabled?: boolean; icon?: Icon; variant?: 'primary'|'secondary'|'outline'|'gold' }) {
  const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  return <View style={{gap:8,flexGrow:1}}><Button label={busy?'Please wait…':label} icon={icon} disabled={busy||disabled} variant={variant??(secondary?'outline':'primary')} onPress={()=>{setBusy(true);setError('');void run().catch(e=>setError(e instanceof Error?e.message:'Please try again.')).finally(()=>setBusy(false));}}/>{error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}</View>;
}

const styles = StyleSheet.create({
  footer: { backgroundColor: c.surface, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderWidth: 1, borderRadius: theme.radius.control, backgroundColor: c.surface },
  chip: { minHeight: 40, paddingHorizontal: 16, justifyContent: 'center', borderRadius: theme.radius.pill, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border },
  dot: { position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: c.error, color: c.onPrimary, fontSize: 10, lineHeight: 18, textAlign: 'center', fontFamily: f.semibold, overflow: 'hidden' },
  rowIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: theme.radius.pill, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, padding: 4 },
  step: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primarySoft },
  fabWrap: { position: 'absolute', right: 20, bottom: 20 },
  fab: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary, borderWidth: 3, borderColor: c.goldLight,
    shadowColor: c.primaryDeep, shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: c.accentSoft },
});
