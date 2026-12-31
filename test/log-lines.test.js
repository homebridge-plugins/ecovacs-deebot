import { createRequire } from 'node:module'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)

/**
 * The library writes extra log lines when it runs with NODE_ENV=development. They use the colours of the package chalk.
 */
describe.each(['stable', 'alpha'])('the log lines for developers of %s', (folder) => {
  const tools = require(`@homebridge-plugins/ecovacs-deebot/${folder}/library/tools.js`)
  let written

  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'development')
    written = vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each(Object.keys(tools).filter(x => /^envLog./.test(x)))('%s writes a line', (name) => {
    tools[name]('some text', 'some text')
    expect(written.mock.calls.flat().join(' ')).toContain('some text')
  })
})
