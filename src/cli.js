/**
 * The interactive command-line shopping cart.
 *
 * This module uses Node's readline helper (through `askQuestion`) to read user
 * input. `ask` and `log` are injected so the entire flow can be unit tested
 * with scripted answers instead of a real terminal.
 *
 * Supported commands: add, cart, checkout and exit.
 */

import { askQuestion } from './askQuestion.js'
import {
  addToCart,
  calculateCartTotal,
  checkout,
  createCart
} from './cart.js'
import { createProducts, findProductById } from './products.js'

const COMMAND_PROMPT = 'Enter a command (add, cart, checkout, exit): '

/**
 * Format a price with two decimals.
 *
 * @param {number} value The price to format.
 * @returns {string} The formatted price.
 */
export function formatPrice (value) {
  return value.toFixed(2)
}

/**
 * Format the product list shown when the application starts.
 *
 * @param {Array<object>} products The products to show.
 * @returns {string} A printable product list.
 */
export function formatProductList (products) {
  const lines = products.map(
    (product) =>
      `  ${product.id}) ${product.name} - ${formatPrice(product.price)} ` +
      `(${product.quantity} in stock)`
  )

  return ['Available products:', ...lines].join('\n')
}

/**
 * Format the current cart contents.
 *
 * @param {Array<object>} cart The cart to show.
 * @param {Array<object>} products The product catalogue used for names.
 * @returns {string} A printable cart summary.
 */
export function formatCart (cart, products) {
  if (cart.length === 0) {
    return 'Your cart is empty.'
  }

  const lines = cart.map((item) => {
    const product = findProductById(products, item.productId)
    const name = product ? product.name : `Product #${item.productId}`

    return `  ${item.quantity} x ${name} - ${formatPrice(item.totalPrice)}`
  })

  return [
    'Your cart:',
    ...lines,
    `Cart total: ${formatPrice(calculateCartTotal(cart))}`
  ].join('\n')
}

/**
 * Parse user input as a positive whole number.
 *
 * @param {string} input The raw user input.
 * @returns {number|null} The parsed number, or null when invalid.
 */
export function parseQuantity (input) {
  const text = String(input).trim()

  if (!/^\d+$/.test(text)) {
    return null
  }

  const quantity = Number(text)

  return Number.isSafeInteger(quantity) && quantity > 0 ? quantity : null
}

/**
 * Print the items that were bought. The checkout function clears the cart, so
 * the caller passes a snapshot taken before checkout.
 *
 * @param {Array<object>} items The cart items before checkout.
 * @param {Array<object>} products The catalogue used for product names.
 * @param {Function} log Function used to print output.
 */
function logReceipt (items, products, log) {
  for (const item of items) {
    const product = findProductById(products, item.productId)
    const name = product ? product.name : `Product #${item.productId}`

    log(`  ${item.quantity} x ${name} - ${formatPrice(item.totalPrice)}`)
  }
}

/**
 * Run the shopping cart until the user exits.
 *
 * @param {object} options Options for the run.
 * @param {Array<object>} [options.products] The catalogue to shop from.
 * @param {Function} [options.ask] Async function used to ask the user a question.
 * @param {Function} [options.log] Function used to print output.
 * @returns {Promise<Array<object>>} The current cart when the user exits.
 */
export async function runCli ({
  products = createProducts(),
  ask = askQuestion,
  log = console.log
} = {}) {
  if (typeof ask !== 'function') {
    throw new TypeError('runCli requires an ask function.')
  }

  const cart = createCart()

  log('Welcome to the CLI shopping cart!')
  log(formatProductList(products))

  while (true) {
    const answer = await ask(COMMAND_PROMPT)

    if (answer === undefined || answer === null) {
      log('No more input. Goodbye!')
      return cart
    }

    const command = String(answer).trim().toLowerCase()

    if (command === 'exit') {
      log('Goodbye!')
      return cart
    }

    if (command === 'cart') {
      log(formatCart(cart, products))
      continue
    }

    if (command === 'checkout') {
      const items = cart.map((item) => ({ ...item }))
      const result = checkout(products, cart)

      if (!result.ok) {
        log(result.message)
        continue
      }

      log('Checkout complete!')
      logReceipt(items, products, log)
      log(`Total paid: ${formatPrice(result.total)}`)
      log(formatProductList(products))
      continue
    }

    if (command === 'add') {
      const idAnswer = await ask('Enter the product ID: ')

      if (idAnswer === undefined || idAnswer === null) {
        log('No more input. Goodbye!')
        return cart
      }

      const productId = parseQuantity(idAnswer)

      if (productId === null) {
        log('Product ID must be a positive whole number.')
        continue
      }

      const product = findProductById(products, productId)

      if (!product) {
        log(`Product with ID ${productId} was not found.`)
        continue
      }

      const quantityAnswer = await ask('Enter the quantity: ')

      if (quantityAnswer === undefined || quantityAnswer === null) {
        log('No more input. Goodbye!')
        return cart
      }

      const qty = parseQuantity(quantityAnswer)

      if (qty === null) {
        log('Quantity must be a positive whole number.')
        continue
      }

      const result = addToCart(products, cart, productId, qty)
      log(result.message)
      continue
    }

    log(`Unknown command: "${command}".`)
  }
}
