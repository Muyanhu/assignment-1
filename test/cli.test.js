import { describe, expect, it } from 'vitest'

import { createProducts, findProductById } from '../src/products.js'
import {
  formatPrice,
  parseQuantity,
  runCli
} from '../src/cli.js'

function createFakeAsk (answers) {
  const calls = []

  async function ask (question) {
    calls.push(question)
    return answers.shift()
  }

  ask.calls = calls
  return ask
}

function createLogCapture () {
  const lines = []

  function log (message) {
    lines.push(String(message))
  }

  log.lines = lines
  log.text = () => lines.join('\n')
  return log
}

describe('runCli', () => {
  it('lists the products on startup and exits', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toContain('Available products')
    for (const product of products) {
      expect(log.text()).toContain(product.name)
      expect(log.text()).not.toContain(product.description)
    }
    expect(log.text()).toMatch(/goodbye/i)
    expect(ask.calls).toHaveLength(1)
  })

  it('resets every product to 10 items on a new run after exit', async () => {
    const firstAsk = createFakeAsk(['add', '2', '3', 'checkout', 'exit'])
    const firstLog = createLogCapture()

    await runCli({ ask: firstAsk, log: firstLog })

    expect(firstLog.text()).toContain(
      '2) Wireless Mouse - 399.50 (7 in stock)'
    )

    const secondAsk = createFakeAsk(['exit'])
    const secondLog = createLogCapture()

    await runCli({ ask: secondAsk, log: secondLog })

    expect(secondLog.text()).toContain(
      '2) Wireless Mouse - 399.50 (10 in stock)'
    )
  })

  it('adds a product with the add command and returns to the command prompt', async () => {
    const products = createProducts()
    const product = findProductById(products, 2)
    const ask = createFakeAsk(['add', '2', '3', 'exit'])
    const log = createLogCapture()

    const cart = await runCli({ products, ask, log })

    expect(ask.calls).toHaveLength(4)
    expect(ask.calls[1]).toBe('Enter the product ID: ')
    expect(ask.calls[2]).toBe('Enter the quantity: ')
    expect(log.text()).toContain(`Added 3 x ${product.name} to the cart.`)
    expect(cart).toEqual([
      {
        productId: product.id,
        quantity: 3,
        totalPrice: 1198.5
      }
    ])
  })

  it('is case-insensitive and trims command input', async () => {
    const products = createProducts()
    const product = findProductById(products, 2)
    const ask = createFakeAsk(['  ADD  ', ' 2 ', ' 1 ', '  EXIT  '])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toContain(`Added 1 x ${product.name} to the cart.`)
  })

  it('shows the current cart contents and total', async () => {
    const products = createProducts()
    const product = findProductById(products, 3)
    const ask = createFakeAsk(['add', '3', '2', 'cart', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toContain('Your cart:')
    expect(log.text()).toContain(
      `2 x ${product.name} - ${formatPrice(product.price * 2)}`
    )
    expect(log.text()).toContain(
      `Cart total: ${formatPrice(product.price * 2)}`
    )
  })

  it('reports an empty cart when "cart" is used before adding anything', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['cart', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toContain('Your cart is empty.')
  })

  it('rejects a product id that does not exist and keeps looping', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['add', '999', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toContain('Product with ID 999 was not found.')
    expect(ask.calls).toHaveLength(3)
  })

  it('rejects a non-numeric product id', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['add', 'abc', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toContain('Product ID must be a positive whole number.')
    expect(ask.calls).toHaveLength(3)
  })

  it('rejects an unknown command and keeps looping', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['dance', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toMatch(/unknown command/i)
    expect(log.text()).toContain('dance')
    expect(ask.calls).toHaveLength(2)
  })

  it.each(['abc', '0', '-1', '1.5'])(
    'rejects the invalid quantity %s without adding anything',
    async (quantity) => {
      const products = createProducts()
      const product = findProductById(products, 2)
      const ask = createFakeAsk(['add', '2', quantity, 'exit'])
      const log = createLogCapture()

      await runCli({ products, ask, log })

      expect(log.text()).toContain('Quantity must be a positive whole number.')
      expect(log.text()).not.toContain('Added')
      expect(product.quantity).toBe(10)
    }
  )

  it('rejects a quantity larger than the available stock', async () => {
    const products = createProducts()
    const product = findProductById(products, 3)
    const ask = createFakeAsk(['add', '3', '999', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toMatch(/only 10 item\(s\).*available/i)
    expect(log.text()).not.toContain('Added')
    expect(product.quantity).toBe(10)
  })

  it('counts products already in the cart when checking stock', async () => {
    const products = createProducts()
    const ask = createFakeAsk([
      'add', '3', '9',
      'add', '3', '2',
      'exit'
    ])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toContain('Added 9 x USB-C Hub to the cart.')
    expect(log.text()).toMatch(/only 1 item\(s\).*available/i)
  })

  it('handles an empty checkout, reports it and keeps looping', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['checkout', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(log.text()).toMatch(/your cart is empty/i)
    expect(ask.calls).toHaveLength(2)
  })

  it('keeps looping after checkout, shows the menu again and allows more actions', async () => {
    const products = createProducts()
    const product = findProductById(products, 2)
    const ask = createFakeAsk([
      'add', '2', '3', 'checkout',
      'add', '3', '1', 'cart', 'exit'
    ])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(ask.calls).toHaveLength(9)
    expect(product.quantity).toBe(7)
    expect(log.text()).toContain('Checkout complete!')
    expect(log.text()).toContain(
      `3 x ${product.name} - ${formatPrice(product.price * 3)}`
    )
    expect(log.text()).toContain(
      `Total paid: ${formatPrice(product.price * 3)}`
    )
    expect(log.text()).toContain('Added 1 x USB-C Hub to the cart.')
    expect(log.text()).toContain('Your cart:')
    expect(log.text()).toContain('USB-C Hub')
    expect(log.text()).toContain('Goodbye!')
    expect(log.text().match(/Available products:/g)).toHaveLength(2)
  })

  it('stops with a goodbye message when the input stream ends at the command prompt', async () => {
    const products = createProducts()
    const ask = createFakeAsk([undefined])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(ask.calls).toHaveLength(1)
    expect(log.text()).toMatch(/no more input.*goodbye/i)
  })

  it('stops with a goodbye message when the input stream ends at the product id', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['add', undefined])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(ask.calls).toHaveLength(2)
    expect(log.text()).toMatch(/no more input.*goodbye/i)
  })

  it('stops with a goodbye message when the input stream ends at the quantity', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['add', '2', undefined])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(ask.calls).toHaveLength(3)
    expect(log.text()).toMatch(/no more input.*goodbye/i)
  })

  it('does not exit for quit, only for exit', async () => {
    const products = createProducts()
    const ask = createFakeAsk(['quit', 'exit'])
    const log = createLogCapture()

    await runCli({ products, ask, log })

    expect(ask.calls).toHaveLength(2)
    expect(log.text()).toContain('Unknown command: "quit".')
    expect(log.text()).toContain('Goodbye!')
  })

  it('requires an ask function', async () => {
    const products = createProducts()
    const log = createLogCapture()

    await expect(runCli({ products, ask: null, log })).rejects.toThrow(
      TypeError
    )
  })
})

describe('formatPrice', () => {
  it('formats a number with two decimals', () => {
    expect(formatPrice(899)).toBe('899.00')
    expect(formatPrice(1198.5)).toBe('1198.50')
  })
})

describe('parseQuantity', () => {
  it.each([
    ['1', 1],
    [' 03 ', 3],
    ['10', 10]
  ])('parses %s as %i', (input, expected) => {
    expect(parseQuantity(input)).toBe(expected)
  })

  it.each(['', '0', '-1', '1.5', 'abc', '2abc', '99999999999999999999'])(
    'rejects %s',
    (input) => {
      expect(parseQuantity(input)).toBeNull()
    }
  )
})
