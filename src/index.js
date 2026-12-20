/**
 * Application entry point. The interactive loop lives in cli.js so it can be
 * tested without a terminal. Running `npm start` starts the CLI.
 */

import { pathToFileURL } from 'node:url'

import { askQuestion, noMoreQuestions } from './askQuestion.js'
import { runCli } from './cli.js'

/**
 * Start the application. Dependencies can be replaced in tests.
 *
 * @param {object} options Options passed on to the CLI loop.
 * @param {Array<object>} [options.products] The catalogue to use.
 * @param {Function} [options.ask] Function used to read user input.
 * @param {Function} [options.log] Function used to print output.
 * @returns {Promise<Array<object>>} The resulting cart.
 */
export async function main ({
  products,
  ask = askQuestion,
  log = console.log
} = {}) {
  return runCli({ products, ask, log })
}

const isEntryPoint =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href

if (isEntryPoint) {
  try {
    await main()
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  } finally {
    noMoreQuestions()
  }
}
