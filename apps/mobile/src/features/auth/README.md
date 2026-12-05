# Authentication

Own sign-in, registration, password reset, session context and native auth
callbacks. Use `@/lib/supabase/client`; browser cookie helpers and the web auth
provider cannot run on a device. Add `api/`, `hooks/`, `screens/` and `index.ts`
as the feature is implemented. Configure allowed deep-link redirects in Supabase
and handle confirmation/recovery explicitly before exposing those flows.
