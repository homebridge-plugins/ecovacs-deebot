import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const NAME = '@homebridge-plugins/ecovacs-deebot'

describe('the two copies', () => {
  it.each([
    [NAME, 'stable', '0.9.6-beta.12'],
    [`${NAME}/alpha`, 'alpha', '1.0.0-alpha.23'],
  ])('can load %s', (name, folder, version) => {
    const { EcoVacsAPI, countries } = require(name)
    expect(new EcoVacsAPI('0'.repeat(32), 'nl', 'eu').getVersion()).toBe(version)
    expect(countries.NL).toBeDefined()
    expect(require(`${NAME}/${folder}/library/tools.js`)).toBeDefined()
  })

  it('does not need the package that draws maps', () => {
    const { dependencies } = require(`${NAME}/package.json`)
    expect(Object.keys(dependencies)).not.toContain('canvas')
    expect(require(`${NAME}/stable/library/tools.js`).isCanvasModuleAvailable()).toBe(false)
  })
})
