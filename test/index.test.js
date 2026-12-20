/** Tests for the application entry point. The interactive loop itself is
 * tested in cli.test.js; here we verify the wiring in src/index.js.
 */

import { describe, expect, it } from 'vitest'

import { main } from '../src/index.js'
import { createProducts, findProductById } from '../src/products.js'

describe('main', () => {
  it('runs a complete shopping flow and checks out', async () => {
    const products = createProducts()
    const product = findProductById(products, 1)
    const answers = ['add', '1', '1', 'checkout', 'exit']
    const questions = []
    const lines = []

    async function ask (question) {
      questions.push(question)
      return answers.shift()
    }

    await main({
      products,
      ask,
      log: (message) => lines.push(String(message))
    })

    expect(questions).toHaveLength(5)
    expect(product.quantity).toBe(9)
    expect(lines.join('\n')).toContain('Checkout complete!')
    expect(lines.join('\n')).toContain('Total paid: 899.00')
    expect(lines.join('\n').match(/Available products:/g)).toHaveLength(2)
  })
})
