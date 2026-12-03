import assert from 'node:assert/strict'
import { activeVariants, startingPrice, selectCatalog, productsInCollection, type CatalogProduct } from '../src/features/catalog/model'

const products: CatalogProduct[] = [
 {id:'ghee',slug:'ghee',name:'Ghee',collectionIds:['pantry','gifts'],variants:[{sku:'G500',label:'500 g',price:800,active:true},{sku:'G1',label:'1 kg',price:1500,active:true},{sku:'OLD',label:'Old pack',price:1,active:false}]},
 {id:'gift',slug:'gift',name:'Gift Box',collectionIds:['gifts'],variants:[{sku:'BOX3',label:'Pack of 3',price:3200,active:true}]},
 {id:'unavailable',slug:'unavailable',name:'Unavailable',collectionIds:[],variants:[]},
]
assert.equal(startingPrice(products[0]),800)
assert.equal(activeVariants(products[0]).length,2)
assert.equal(startingPrice(products[2]),null)
assert.equal(productsInCollection(products,'gifts').length,2)
assert.equal(selectCatalog(products,new URLSearchParams('price=under-1000')).products[0].id,'ghee')
assert.deepEqual(selectCatalog(products,new URLSearchParams('sort=price-desc')).products.map(p=>p.id),['gift','ghee','unavailable'])
assert.equal(selectCatalog(products,new URLSearchParams('collection=gifts&q=box')).total,1)
assert.equal(selectCatalog(products,new URLSearchParams('q=missing')).total,0)
const many = Array.from({length:27},(_,i)=>({...products[0],id:String(i)}))
assert.equal(selectCatalog(many,new URLSearchParams('page=2')).products[0].id,'12')
assert.equal(selectCatalog(many,new URLSearchParams('page=999')).products.length,3)
assert.equal(selectCatalog(many,new URLSearchParams('page=bad')).page,1)
console.log('Catalog model checks passed: mixed packs, inactive variants, memberships, prices, search and pagination.')
