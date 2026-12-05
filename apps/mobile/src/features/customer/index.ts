import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth';
import { api } from '@/lib/api/client';
import type { Profile } from '@/lib/api/types';

export function useProfile() {
  const {session}=useAuth();
  return useQuery({queryKey:['profile',session?.user.id],queryFn:({signal})=>api<Profile>('profile',undefined,{signal}),enabled:!!session});
}
export function useSaveProfile() {
  const {session}=useAuth();const client=useQueryClient();
  return useMutation({mutationFn:(patch:Partial<Profile>&{markNotificationsRead?:boolean})=>api<Profile>('profile',patch),onSuccess:data=>client.setQueryData(['profile',session?.user.id],data)});
}
