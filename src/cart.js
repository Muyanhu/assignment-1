/**
 * Pure shopping-cart logic. Keeping this separate from the readline based CLI
 * makes every rule easy to unit test without starting an interactive process.
 *
 * The public functions follow the names and signatures from the assignment:
 *   findProductById(products, id)
 *   addToCart(products, cart, productId, qty)
 *   calculateCartTotal(cart)
 *   checkout(products, cart)
 */

import { findProductById } from './products.js'

export { findProductById }

/**
 * Create an empty cart.
 *
 * @returns {Array<object>} An empty cart array.
 */
export function createCart () {
  return []
}

/**
 * Find the cart entry for a product.
 *
 * @param {Array<object>} cart The cart to search.
 * @param {number} productId The product id.
 * @returns {object|undefined} The matching cart item, if any.
 */
export function getCartItem (cart, productId) {
  return cart.find((item) => item.productId === productId)
}

/**
 * Round a price to two decimals to avoid floating point artefacts.
 *
 * @param {number} value The value to round.
 * @returns {number} The rounded value.
 */
function roundPrice (value) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/**
 * Add a product to the cart. Adding the same product again merges the
 * quantities and recalculates the entry's total price.
 *
 * The cart is only modified when every validation passes, so a failed call
 * always leaves it exactly as it was.
 *
 * @param {Array<object>} products The product catalogue to search.
 * @param {Array<object>} cart The cart to add to.
 * @param {number} productId The id of the product to add.
 * @param {number} qty A positive whole number.
 * @returns {{ok: boolean, message: string}} The result of the operation.
 */
export function addToCart (products, cart, productId, qty) {
  if (!Array.isArray(products) || !Array.isArray(cart)) {
    return { ok: false, message: 'Products and cart must be arrays.' }
  }

  const product = findProductById(products, productId)

  if (!product) {
    return {
      ok: false,
      message: `Product with ID ${productId} was not found.`
    }
  }

  if (!Number.isInteger(qty) || qty <= 0) {
    return {
      ok: false,
      message: 'Quantity must be a positive whole number.'
    }
  }

  const existingItem = getCartItem(cart, productId)
  const quantityInCart = existingItem ? existingItem.quantity : 0
  const available = product.quantity - quantityInCart

  if (qty > available) {
    return {
      ok: false,
      message: `Only ${Math.max(available, 0)} item(s) of ${product.name} are available.`
    }
  }

  if (existingItem) {
    existingItem.quantity += qty
    existingItem.totalPrice = roundPrice(existingItem.quantity * product.price)
  } else {
    cart.push({
      productId: product.id,
      quantity: qty,
      totalPrice: roundPrice(qty * product.price)
    })
  }

  return {
    ok: true,
    message: `Added ${qty} x ${product.name} to the cart.`
  }
}

/**
 * Calculate the total cost of everything in the cart.
 *
 * @param {Array<object>} cart The cart to total.
 * @returns {number} The total, rounded to two decimals.
 * @throws {TypeError} When the supplied cart is not an array.
 */
export function calculateCartTotal (cart) {
  if (!Array.isArray(cart)) {
    throw new TypeError('Cart must be an array.')
  }

  return roundPrice(
    cart.reduce((total, item) => total + item.totalPrice, 0)
  )
}

/**
 * Check out the cart: validate every entry, reduce the available quantities
 * and clear the cart. The stock checks happen before any product is changed,
 * so a failed checkout never leaves the catalogue half-updated.
 *
 * @param {Array<object>} products The product catalogue to update.
 * @param {Array<object>} cart The cart to check out.
 * @returns {{ok: boolean, total: number, message: string}} The checkout result.
 */
export function checkout (products, cart) {
  if (!Array.isArray(products) || !Array.isArray(cart)) {
    return { ok: false, total: 0, message: 'Products and cart must be arrays.' }
  }

  if (cart.length === 0) {
    return { ok: false, total: 0, message: 'Your cart is empty.' }
  }

  const total = calculateCartTotal(cart)
  const quantities = new Map()

  for (const item of cart) {
    const product = findProductById(products, item.productId)

    if (!product) {
      return {
        ok: false,
        total,
        message: `Product with ID ${item.productId} was not found.`
      }
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return {
        ok: false,
        total,
        message: 'Quantity must be a positive whole number.'
      }
    }

    quantities.set(
      product.id,
      (quantities.get(product.id) ?? 0) + item.quantity
    )
  }

  for (const [productId, quantity] of quantities) {
    const product = findProductById(products, productId)

    if (quantity > product.quantity) {
      return {
        ok: false,
        total,
        message: `Only ${product.quantity} item(s) of ${product.name} are available.`
      }
    }
  }

  for (const [productId, quantity] of quantities) {
    const product = findProductById(products, productId)
    product.quantity -= quantity
  }

  cart.length = 0

  return { ok: true, total, message: 'Checkout successful.' }
}
