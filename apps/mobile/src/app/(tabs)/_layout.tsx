import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeTabs } from 'expo-router/native-tabs';

import { useCart } from '@/features/cart';
import { theme } from '@/theme/tokens';

const tabs = [
  ['index', 'Home', 'house', 'home-outline'],
  ['shop', 'Shop', 'bag', 'storefront-outline'],
  ['cart', 'Cart', 'cart', 'cart-outline'],
  ['account', 'Account', 'person', 'person-outline'],
] as const;

export default function TabsLayout() {
  const count = useCart().data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  return (
    <NativeTabs tintColor={theme.colors.primary} backgroundColor={theme.colors.surface}
      labelStyle={{ fontFamily: theme.font.medium, fontSize: 11 }}>
      {tabs.map(([name, label, sf, icon]) => (
        <NativeTabs.Trigger key={name} name={name}>
          {/* SF Symbols on iOS; Android uses Ionicons, which needs no extra native module. */}
          <NativeTabs.Trigger.Icon sf={sf} src={<NativeTabs.Trigger.VectorIcon family={Ionicons} name={icon} />} />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          {name === 'cart' && count > 0 && <NativeTabs.Trigger.Badge>{String(count)}</NativeTabs.Trigger.Badge>}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
