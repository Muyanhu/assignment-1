/**
 * The product catalogue used by the shopping cart.
 *
 * Each product has the properties required by the assignment:
 * id, name, description, price and available quantity.
 */

export const PRODUCTS = Object.freeze([
  {
    id: 1,
    name: 'Mechanical Keyboard',
    description: 'Compact keyboard with tactile switches and a Swedish layout.',
    price: 899,
    quantity: 10
  },
  {
    id: 2,
    name: 'Wireless Mouse',
    description: 'Ergonomic mouse with silent buttons and USB-C charging.',
    price: 399.5,
    quantity: 10
  },
  {
    id: 3,
    name: 'USB-C Hub',
    description: 'Seven-port hub with HDMI, USB 3.0 and card readers.',
    price: 649,
    quantity: 10
  },
  {
    id: 4,
    name: 'Laptop Stand',
    description: 'Adjustable aluminium stand for laptops up to 17 inches.',
    price: 499,
    quantity: 10
  },
  {
    id: 5,
    name: 'Noise-Cancelling Headphones',
    description: 'Over-ear headphones with active noise cancellation.',
    price: 2499,
    quantity: 10
  }
])

/**
 * Return a fresh copy of the catalogue. Tests and the CLI can change the
 * returned objects without affecting the original product list.
 *
 * @returns {Array<object>} A copy of every product.
 */
export function createProducts () {
  return PRODUCTS.map((product) => ({ ...product }))
}

/**
 * Find a product by its id.
 *
 * @param {Array<object>} products The product list to search.
 * @param {number} id The product id.
 * @returns {object|null} The matching product, or null when it is not found.
 */
export function findProductById (products, id) {
  if (!Array.isArray(products)) {
    return null
  }

  return products.find((product) => product.id === id) ?? null
}
