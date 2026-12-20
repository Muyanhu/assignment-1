import { beforeEach, describe, expect, it } from 'vitest'

import {
  addToCart,
  calculateCartTotal,
  checkout,
  createCart,
  getCartItem
} from '../src/cart.js'
import { createProducts, findProductById } from '../src/products.js'

const roundPrice = (value) => Math.round((value + Number.EPSILON) * 100) / 100

describe('addToCart', () => {
  let products
  let cart

  beforeEach(() => {
    products = createProducts()
    cart = createCart()
  })

  it('adds a product to the cart successfully', () => {
    const product = findProductById(products, 1)

    const result = addToCart(products, cart, product.id, 2)

    expect(result).toEqual({
      ok: true,
      message: `Added 2 x ${product.name} to the cart.`
    })
    expect(cart).toEqual([
      {
        productId: product.id,
        quantity: 2,
        totalPrice: roundPrice(product.price * 2)
      }
    ])
  })

  it('rejects the operation if the product does not exist', () => {
    const result = addToCart(products, cart, 999, 1)

    expect(result).toEqual({
      ok: false,
      message: 'Product with ID 999 was not found.'
    })
    expect(cart).toEqual([])
  })

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '2', null])(
    'rejects the operation if the requested quantity %s is invalid',
    (qty) => {
      const result = addToCart(products, cart, 1, qty)

      expect(result).toEqual({
        ok: false,
        message: 'Quantity must be a positive whole number.'
      })
      expect(cart).toEqual([])
    }
  )

  it('rejects the operation if there is not enough stock', () => {
    const product = findProductById(products, 3)

    const result = addToCart(products, cart, product.id, product.quantity + 1)

    expect(result.ok).toBe(false)
    expect(result.message).toContain(`Only ${product.quantity} item(s)`)
    expect(cart).toEqual([])
  })

  it('updates quantity when the product already exists in the cart', () => {
    const product = findProductById(products, 2)

    addToCart(products, cart, product.id, 2)
    const result = addToCart(products, cart, product.id, 1)

    expect(result.ok).toBe(true)
    expect(cart).toHaveLength(1)
    expect(cart[0]).toEqual({
      productId: product.id,
      quantity: 3,
      totalPrice: roundPrice(product.price * 3)
    })
  })

  it('counts quantities already in the cart when checking stock', () => {
    const product = findProductById(products, 3)

    addToCart(products, cart, product.id, product.quantity - 1)
    const result = addToCart(products, cart, product.id, 2)

    expect(result.ok).toBe(false)
    expect(result.message).toContain('Only 1 item(s)')
    expect(cart[0].quantity).toBe(product.quantity - 1)
  })

  it('allows adding exactly the available quantity', () => {
    const product = findProductById(products, 1)

    const result = addToCart(products, cart, product.id, product.quantity)

    expect(result.ok).toBe(true)
    expect(cart[0].quantity).toBe(product.quantity)
  })

  it('rejects a product that is out of stock', () => {
    const product = findProductById(products, 4)
    product.quantity = 0

    const result = addToCart(products, cart, product.id, 1)

    expect(result.ok).toBe(false)
    expect(result.message).toContain('Only 0 item(s)')
  })

  it('does not change the cart when adding fails', () => {
    const result = addToCart(products, cart, 1, 99)

    expect(result.ok).toBe(false)
    expect(cart).toEqual([])
  })

  it('does not change the product stock when adding to the cart', () => {
    const product = findProductById(products, 1)
    const stock = product.quantity

    addToCart(products, cart, product.id, 2)

    expect(product.quantity).toBe(stock)
  })

  it('rejects non-array arguments instead of throwing', () => {
    expect(addToCart(null, cart, 1, 1)).toEqual({
      ok: false,
      message: 'Products and cart must be arrays.'
    })
    expect(addToCart(products, null, 1, 1)).toEqual({
      ok: false,
      message: 'Products and cart must be arrays.'
    })
  })
})

describe('getCartItem', () => {
  it('returns the matching cart item or undefined', () => {
    const products = createProducts()
    const cart = createCart()
    const product = findProductById(products, 1)

    addToCart(products, cart, product.id, 1)

    expect(getCartItem(cart, product.id)).toBe(cart[0])
    expect(getCartItem(cart, 999)).toBeUndefined()
  })
})

describe('calculateCartTotal', () => {
  it('handles an empty shopping cart', () => {
    expect(calculateCartTotal(createCart())).toBe(0)
  })

  it('calculates the total price of all cart items', () => {
    const cart = [
      { productId: 1, quantity: 2, totalPrice: 1798 },
      { productId: 2, quantity: 3, totalPrice: 1198.5 }
    ]

    expect(calculateCartTotal(cart)).toBe(2996.5)
  })

  it('rounds floating point sums to two decimals', () => {
    const cart = [
      { productId: 1, quantity: 1, totalPrice: 0.1 },
      { productId: 2, quantity: 1, totalPrice: 0.2 }
    ]

    expect(calculateCartTotal(cart)).toBe(0.3)
  })

  it('throws a TypeError when the cart is not an array', () => {
    expect(() => calculateCartTotal(null)).toThrow(TypeError)
  })
})

describe('checkout', () => {
  let products
  let cart

  beforeEach(() => {
    products = createProducts()
    cart = createCart()
  })

  it('rejects checkout when the cart is empty', () => {
    const result = checkout(products, cart)

    expect(result).toEqual({
      ok: false,
      total: 0,
      message: 'Your cart is empty.'
    })
    expect(cart).toEqual([])
  })

  it('reduces stock and clears the cart after a successful checkout', () => {
    const first = findProductById(products, 1)
    const second = findProductById(products, 2)
    const third = findProductById(products, 3)
    const firstStock = first.quantity
    const secondStock = second.quantity
    const thirdStock = third.quantity

    addToCart(products, cart, first.id, 2)
    addToCart(products, cart, second.id, 3)
    const expectedTotal = calculateCartTotal(cart)

    const result = checkout(products, cart)

    expect(result).toEqual({
      ok: true,
      total: expectedTotal,
      message: 'Checkout successful.'
    })
    expect(first.quantity).toBe(firstStock - 2)
    expect(second.quantity).toBe(secondStock - 3)
    expect(third.quantity).toBe(thirdStock)
    expect(cart).toEqual([])
  })

  it('calculates the total for a single item checkout', () => {
    const product = findProductById(products, 5)
    const stock = product.quantity

    addToCart(products, cart, product.id, 2)

    const result = checkout(products, cart)

    expect(result.ok).toBe(true)
    expect(result.total).toBe(roundPrice(product.price * 2))
    expect(product.quantity).toBe(stock - 2)
    expect(cart).toEqual([])
  })

  it('rejects checkout and leaves all stock untouched when one item cannot be fulfilled', () => {
    const first = findProductById(products, 1)
    const second = findProductById(products, 2)
    const firstStock = first.quantity

    addToCart(products, cart, first.id, 1)
    addToCart(products, cart, second.id, 1)

    // Simulate stock changing after the items were put in the cart.
    second.quantity = 0

    const result = checkout(products, cart)

    expect(result.ok).toBe(false)
    expect(result.message).toContain('Only 0 item(s)')
    expect(result.total).toBe(calculateCartTotal(cart))
    expect(first.quantity).toBe(firstStock)
    expect(second.quantity).toBe(0)
    expect(cart).toHaveLength(2)
  })

  it('rejects checkout when a cart item refers to a removed product', () => {
    cart.push({ productId: 999, quantity: 1, totalPrice: 100 })

    const result = checkout(products, cart)

    expect(result.ok).toBe(false)
    expect(result.message).toBe('Product with ID 999 was not found.')
    expect(cart).toHaveLength(1)
  })

  it('rejects checkout when a cart item has an invalid quantity', () => {
    const product = findProductById(products, 1)
    const stock = product.quantity

    cart.push({ productId: product.id, quantity: 0, totalPrice: 0 })

    const result = checkout(products, cart)

    expect(result.ok).toBe(false)
    expect(result.message).toBe('Quantity must be a positive whole number.')
    expect(product.quantity).toBe(stock)
    expect(cart).toHaveLength(1)
  })

  it('aggregates duplicate cart rows and checks stock atomically', () => {
    const product = findProductById(products, 3)

    cart.push(
      { productId: product.id, quantity: 6, totalPrice: 3894 },
      { productId: product.id, quantity: 6, totalPrice: 3894 }
    )

    const result = checkout(products, cart)

    expect(result.ok).toBe(false)
    expect(result.message).toContain('Only 10 item(s)')
    expect(product.quantity).toBe(10)
    expect(cart).toHaveLength(2)
  })

  it('rejects invalid arguments instead of throwing', () => {
    expect(checkout(null, cart)).toEqual({
      ok: false,
      total: 0,
      message: 'Products and cart must be arrays.'
    })
    expect(checkout(products, null)).toEqual({
      ok: false,
      total: 0,
      message: 'Products and cart must be arrays.'
    })
  })
})
