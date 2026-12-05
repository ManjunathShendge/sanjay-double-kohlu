import { router } from 'expo-router';

import { Heading, Page, RowLink } from '@/components/ui/shop';

export default function NotFoundScreen() {
  return <Page><Heading title="This page could not be found."/><RowLink title="Return to the shop" onPress={()=>router.replace('/')}/></Page>;
}
