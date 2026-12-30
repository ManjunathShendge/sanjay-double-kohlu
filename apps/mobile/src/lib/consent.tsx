import { router } from 'expo-router';
import { Text } from 'react-native';
import { s } from '@/components/ui/shop';

/** Must match CONSENT_VERSION on the website (src/lib/consent.ts). */
export const CONSENT_VERSION = '2026-12-30';
export const CONSENT_REQUIRED = 'Please tick the box to agree before continuing.';

/** Saved on the account at sign-up, and after a sign-in when the policies have changed. */
export const consentMetadata = () => ({ consent_version: CONSENT_VERSION, consent_at: new Date().toISOString() });

/** "I agree to the terms and privacy policy, and to …", with a link to the policies. */
export function ConsentText({ purpose }: { purpose: string }) {
  return <Text style={[s.muted,{flex:1}]}>I agree to the <Text style={s.link} onPress={()=>router.push('/policies')}>terms and privacy policy</Text>, and to my details being used to {purpose}.</Text>;
}
