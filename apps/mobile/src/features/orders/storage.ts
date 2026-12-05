import * as SecureStore from 'expo-secure-store';

export async function rememberOrder(number:string,cartKey:string) {
  await SecureStore.setItemAsync(`order-${number}`,cartKey);
  const raw=await SecureStore.getItemAsync('recent-orders');let orders:string[]=[];
  try{const parsed:unknown=JSON.parse(raw??'[]');if(Array.isArray(parsed))orders=parsed.filter((v):v is string=>typeof v==='string');}catch{/* Start a fresh index. */}
  const next=[number,...orders.filter(n=>n!==number)];
  for(const expired of next.slice(10))await SecureStore.deleteItemAsync(`order-${expired}`);
  await SecureStore.setItemAsync('recent-orders',JSON.stringify(next.slice(0,10)));
}
export const orderKey=(number:string)=>SecureStore.getItemAsync(`order-${number}`);
export async function recentOrders():Promise<string[]>{try{return JSON.parse(await SecureStore.getItemAsync('recent-orders')??'[]');}catch{return [];}}
export async function clearOrderKeys(){for(const number of await recentOrders())await SecureStore.deleteItemAsync(`order-${number}`);await SecureStore.deleteItemAsync('recent-orders');}
