import { describe, expect, it } from 'vitest'

import {
  PRODUCTS,
  createProducts,
  findProductById
} from '../src/products.js'

describe('product catalogue', () => {
  it('contains an initial list with the required properties', () => {
    const products = createProducts()

    expect(products.length).toBeGreaterThanOrEqual(4)

    for (const product of products) {
      expect(product).toEqual({
        id: expect.any(Number),
        name: expect.any(String),
        description: expect.any(String),
        price: expect.any(Number),
        quantity: expect.any(Number)
      })
      expect(product.id).toBeGreaterThan(0)
      expect(Number.isInteger(product.id)).toBe(true)
      expect(product.name.trim().length).toBeGreaterThan(0)
      expect(product.description.trim().length).toBeGreaterThan(0)
      expect(product.price).toBeGreaterThan(0)
      expect(Number.isInteger(product.quantity)).toBe(true)
      expect(product.quantity).toBeGreaterThanOrEqual(0)
    }
  })

  it('uses unique product ids', () => {
    const ids = createProducts().map((product) => product.id)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('starts every product with 10 items', () => {
    const products = createProducts()

    for (const product of products) {
      expect(product.quantity).toBe(10)
    }
  })

  it('returns a fresh copy so a test or the CLI cannot change the catalogue', () => {
    const first = createProducts()
    first[0].name = 'Changed name'
    first[0].quantity = 999

    const second = createProducts()

    expect(second[0]).toEqual(PRODUCTS[0])
    expect(second[0]).not.toBe(PRODUCTS[0])
  })
})

describe('findProductById', () => {
  it('finds a product by its id', () => {
    const products = createProducts()
    const expected = products[2]

    expect(findProductById(products, expected.id)).toBe(expected)
  })

  it('returns null when the product id cannot be found', () => {
    const products = createProducts()

    expect(findProductById(products, -1)).toBeNull()
    expect(findProductById(products, 999999)).toBeNull()
    expect(findProductById([], 1)).toBeNull()
    expect(findProductById(undefined, 1)).toBeNull()
  })
})
