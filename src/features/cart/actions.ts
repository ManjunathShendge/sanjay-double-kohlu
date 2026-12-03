'use server'

import {
  addServerCartItem,
  clearServerCart,
  getServerCart,
  removeServerCartItem,
  setServerCartQuantity,
  syncServerCart,
} from './server/mutations'

export async function getCartAction() {
  return getServerCart()
}

export async function addCartItemAction(sku: string, quantity = 1) {
  return addServerCartItem(sku, quantity)
}

export async function setCartQuantityAction(sku: string, quantity: number) {
  return setServerCartQuantity(sku, quantity)
}

export async function removeCartItemAction(sku: string) {
  return removeServerCartItem(sku)
}

export async function clearCartAction() {
  return clearServerCart()
}

export async function syncCartAction(lines: Array<{ sku: string; quantity: number }>) {
  return syncServerCart(lines)
}
