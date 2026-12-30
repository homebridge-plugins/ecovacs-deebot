import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const NAME = '@homebridge-plugins/ecovacs-deebot'

describe('the two copies', () => {
  it.each([
    [NAME, 'stable', '0.9.6-beta.12'],
    [`${NAME}/alpha`, 'alpha', '1.0.0-alpha.26'],
  ])('can load %s', (name, folder, version) => {
    const { EcoVacsAPI, countries } = require(name)
    expect(new EcoVacsAPI('0'.repeat(32), 'nl', 'eu').getVersion()).toBe(version)
    expect(countries.NL).toBeDefined()
    expect(require(`${NAME}/${folder}/library/tools.js`)).toBeDefined()
  })

  it('know the deebot t9+ and t9 power with class dj8zpr, as they know the other t9+', () => {
    for (const folder of ['stable', 'alpha']) {
      const tools = require(`${NAME}/${folder}/library/tools.js`)
      expect(tools.isKnownDevice('dj8zpr')).toBe(true)
      for (const property of [
        '950type_V2',
        'V2',
        'spot_area',
        'type',
      ]) {
        expect(tools.getDeviceProperty('dj8zpr', property)).toEqual(tools.getDeviceProperty('um2ywg', property))
      }
    }
  })

  it('does not need the package that draws maps', () => {
    const { dependencies } = require(`${NAME}/package.json`)
    expect(Object.keys(dependencies)).not.toContain('canvas')
    expect(require(`${NAME}/stable/library/tools.js`).isCanvasModuleAvailable()).toBe(false)
  })

  // New npm versions refuse a package that has to come from somewhere else
  it('gets every package from npm', () => {
    const { packages } = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
    const elsewhere = Object.values(packages).filter(x => x.resolved && !x.resolved.startsWith('https://registry.npmjs.org/'))
    expect(elsewhere).toEqual([])
  })
})
