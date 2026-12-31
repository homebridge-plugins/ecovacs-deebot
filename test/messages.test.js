import { createRequire } from 'node:module'

import { afterEach, describe, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)
const load = file => require(`@homebridge-plugins/ecovacs-deebot/${file}`)

const Bot950 = load('stable/library/950type/vacBot.js')
const BotOlder = load('stable/library/non950type/vacBot.js')
const MapManager = load('alpha/library/managers/mapManager.js')

const vacuum = {
  did: 'did',
  class: 'yna5xi',
  resource: 'r',
  name: 'n',
  nick: 'n',
  company: 'eco-ng',
}
const make = Bot => new Bot('user', 'ecouser.net', 'r', 'secret', vacuum, 'eu', 'nl')
const listNames = () => Object.getOwnPropertyNames(Array.prototype)
const before = listNames()

// Undo what a failing test did to every list, or the tests after it break too
afterEach(() => {
  listNames().filter(x => !before.includes(x)).forEach(x => delete Array.prototype[x])
})

describe.each([
  [
    'stable',
    () => make(Bot950),
  ],
  [
    'alpha',
    () => new MapManager({
      on: vi.fn(),
    }),
  ],
])('the maps of %s', (_name, create) => {
  const wall = (mid, mssid) => ({
    mid,
    mssid,
    type: 'vw',
    value: '[1,2]',
  })
  const image = (mid, type) => ({
    mid,
    type,
    totalWidth: 1,
    totalHeight: 1,
    pixel: 50,
    totalCount: 1,
    pieceValue: '',
  })

  it('keeps the walls of a map with an unusual id apart from every other list', async () => {
    const bot = create()
    bot.handleMapInfoV2({ mid: '__proto__' })
    await bot.handleMapSubset(wall('__proto__', 'wall'))
    expect(listNames()).toEqual(before)
  })

  it('keeps the rooms of a map with an unusual id apart from every other list', async () => {
    const bot = create()
    bot.handleMapInfoV2({ mid: '__proto__' })
    await bot.handleMapSubset({
      mid: '__proto__',
      mssid: 'room',
      type: 'ar',
      value: '',
      connections: '',
      subtype: '0',
    })
    expect(listNames()).toEqual(before)
  })

  it('keeps the image of a map with an unusual id apart from every other list', async () => {
    const bot = create()
    bot.handleMapInfoV2({ mid: '__proto__' })
    await bot.handleMapImage(image('__proto__', 'picture')).catch(() => {})
    expect(listNames()).toEqual(before)
  })

  it.each([
    [7, 7],
    ['1234', '1234'],
    [0, 0],
    ['0', '0'],
    ['text', 'current'],
  ])('still finds the rooms and walls of map %j', async (mid, stored) => {
    const bot = create()
    bot.handleMapInfoV2({ mid: 'current' })
    const { mapsubsetEvent, mapsubsetData } = await bot.handleMapSubset({
      mid,
      mssid: '3',
      type: 'ar',
      value: '',
      connections: '',
      subtype: '1',
    })
    await bot.handleMapSubset(wall(mid, '4'))
    expect(mapsubsetEvent).toBe('MapSpotAreaInfo')
    expect(bot.mapSpotAreaInfos[stored][3]).toBe(mapsubsetData)
    expect(bot.mapVirtualBoundaryInfos[stored][4]).toBeDefined()

    const subsets = [
      { mssid: '4' },
    ]
    expect(bot.handleMapSet({ mid, type: 'vw', subsets }).mapsetEvent).toBe('skip')
    expect(bot.handleMapSet({ mid, type: 'mw', subsets }).mapsetEvent).toBe('MapVirtualBoundaries')
  })
})

describe('the maps of older robots', () => {
  it('keeps the image of a map with an unusual id apart from every other list', async () => {
    const bot = make(BotOlder)
    bot.run = vi.fn()
    await bot.handleMapInfo({
      attrs: {
        i: '__proto__',
        w: 1,
        c: 1,
        h: 1,
        r: 1,
        p: 50,
        m: '1',
      },
    })
    expect(listNames()).toEqual(before)
    expect(bot.run).toHaveBeenCalledWith('PullMP', 0)
  })
})

describe('long messages', () => {
  const timed = async (run) => {
    const start = performance.now()
    await run()
    return performance.now() - start
  }
  const command = `a${'_'.repeat(100000)}b`

  it.each([
    ['stable', 'stable/library/950type/ecovacsMQTT_JSON.js'],
    ['stable, older robots', 'stable/library/ecovacs.js'],
    ['alpha', 'alpha/library/ecovacsMessageDispatcher.js'],
  ])('does not take long for a long command name in %s', async (_name, file) => {
    const handler = Object.create(load(file).prototype)
    const emit = vi.fn()
    Object.entries({ bot: {}, vacBot: {}, emit }).forEach(([key, value]) => Object.defineProperty(handler, key, { value }))
    expect(await timed(() => handler.handleMessagePayload(command, {}).catch(() => {}))).toBeLessThan(500)
    expect(emit).toHaveBeenCalledWith('messageReceived', `${command} => ${command}`)
  })

  it.each([
    '_onBattery_',
    '__onBattery',
    'onBattery__',
    'onBattery',
    'on_Battery',
  ])('reads the command %s as before', async (name) => {
    const handler = Object.create(load('stable/library/ecovacs.js').prototype)
    const emit = vi.fn()
    Object.assign(handler, { bot: {}, emit })
    await handler.handleMessagePayload(name, {}).catch(() => {})
    expect(emit).toHaveBeenCalledWith('messageReceived', `${name} => ${name.replace(/^_+/, '').replace(/_+$/, '')}`)
  })

  const area = async (p) => {
    const bot = make(BotOlder)
    bot.handleCurrentAreaValues({
      attrs: { p },
    })
    return bot.currentCustomAreaValues
  }

  it('does not take long for a long area', async () => {
    expect(await timed(() => area(`${'0'.repeat(100000)}x`))).toBeLessThan(500)
  })

  it.each([
    ['1,2,3,4', '1.0,2.0,3.0,4.0'],
    ['-1.52,2.,3.25,-4', '-1.5,2.0,3.3,-4.0'],
    ['1,2,3', ''],
    ['1..2,3,4,5', ''],
    ['.5,1,2,3', ''],
  ])('reads the area %s as before', async (p, expected) => {
    expect(await area(p)).toBe(expected)
  })
})
