import { NativeTabs } from 'expo-router/native-tabs';

import { useCart } from '@/features/cart';
import { theme } from '@/theme/tokens';

const tabs = [
  ['index', 'Home', 'house', 'home'],
  ['shop', 'Shop', 'bag', 'storefront'],
  ['cart', 'Cart', 'cart', 'shopping_cart'],
  ['account', 'Account', 'person', 'person'],
] as const;

export default function TabsLayout() {
  const count = useCart().data?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  return (
    <NativeTabs tintColor={theme.colors.primary} backgroundColor={theme.colors.surface}
      labelStyle={{ fontFamily: theme.font.medium, fontSize: 11 }}>
      {tabs.map(([name, label, sf, md]) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Icon sf={sf} md={md} />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
          {name === 'cart' && count > 0 && <NativeTabs.Trigger.Badge>{String(count)}</NativeTabs.Trigger.Badge>}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
