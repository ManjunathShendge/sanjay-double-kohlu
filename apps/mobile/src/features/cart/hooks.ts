import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import type { Cart } from '@/lib/api/types';

export function useCart(coupon='') {
  return useQuery({queryKey:['cart',coupon],queryFn:({signal})=>api<Cart>(`cart?coupon=${encodeURIComponent(coupon)}`,undefined,{signal}),staleTime:0});
}
export function useCartChange() {
  const client=useQueryClient();
  return useMutation({scope:{id:'cart'},mutationFn:(input:{action:'add'|'set'|'remove';sku:string;quantity?:number;coupon?:string})=>api<Cart>('cart',input),onSuccess:async(data,variables)=>{
    client.setQueryData(['cart',variables.coupon??''],data);
    await client.invalidateQueries({queryKey:['cart']});
  }});
}
