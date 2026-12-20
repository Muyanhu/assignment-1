import { beforeEach, describe, expect, it, vi } from 'vitest'

const fakeReadline = vi.hoisted(() => ({
  handlers: new Map(),
  closed: false
}))

vi.mock('node:readline', () => ({
  default: {
    createInterface () {
      return {
        on (event, handler) {
          fakeReadline.handlers.set(event, handler)
        },
        close () {
          fakeReadline.closed = true
          fakeReadline.handlers.get('close')?.()
        }
      }
    }
  }
}))

async function loadModule () {
  vi.resetModules()
  fakeReadline.handlers.clear()
  fakeReadline.closed = false

  return import('../src/askQuestion.js')
}

describe('askQuestion', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('writes the question and resolves buffered lines in order', async () => {
    const { askQuestion } = await loadModule()
    const write = vi
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true)
    const emitLine = (line) => fakeReadline.handlers.get('line')(line)

    emitLine('first')
    emitLine('second')

    await expect(askQuestion('Question 1: ')).resolves.toBe('first')
    await expect(askQuestion('Question 2: ')).resolves.toBe('second')
    expect(write).toHaveBeenNthCalledWith(1, 'Question 1: ')
    expect(write).toHaveBeenNthCalledWith(2, 'Question 2: ')
  })

  it('waits for a line when no input is buffered', async () => {
    const { askQuestion } = await loadModule()
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true)

    const answer = askQuestion('Question: ')
    fakeReadline.handlers.get('line')('typed later')

    await expect(answer).resolves.toBe('typed later')
  })

  it('resolves a pending question with undefined when input closes', async () => {
    const { askQuestion } = await loadModule()
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true)

    const answer = askQuestion('Question: ')
    fakeReadline.handlers.get('close')()

    await expect(answer).resolves.toBeUndefined()
  })

  it('closes the readline interface from noMoreQuestions', async () => {
    const { noMoreQuestions } = await loadModule()

    noMoreQuestions()

    expect(fakeReadline.closed).toBe(true)
  })
})
