import readline from 'node:readline'

// Create readline interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

// Keep answers that arrive before the next question is asked. This makes the
// helper work both in a terminal and when input is piped from a file.
const bufferedLines = []
const pendingQuestions = []

rl.on('line', (line) => {
  const resolve = pendingQuestions.shift()

  if (resolve) {
    resolve(line)
  } else {
    bufferedLines.push(line)
  }
})

rl.on('close', () => {
  while (pendingQuestions.length > 0) {
    pendingQuestions.shift()(undefined)
  }
})

// Ask a question and resolve with the next line of input.
export function askQuestion (query) {
  process.stdout.write(query)

  return new Promise((resolve) => {
    if (bufferedLines.length > 0) {
      resolve(bufferedLines.shift())
    } else {
      pendingQuestions.push(resolve)
    }
  })
}

/** Call this function when you don't need to ask more questions.
 * It will close the readline interface and allow the process to end.
 */
export function noMoreQuestions () {
  rl.close()
}
