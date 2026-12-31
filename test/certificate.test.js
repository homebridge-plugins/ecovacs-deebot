import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { X509Certificate } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import tls from 'node:tls'

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The login token goes to the server of Ecovacs as a password. So a server that cannot prove that it is the one of
 * Ecovacs must not get it.
 */
const require = createRequire(import.meta.url)
const NAME = '@homebridge-plugins/ecovacs-deebot'
const ecovacsCa = require(`${NAME}/stable/library/ecovacsCa.js`)

let folder
let ours
let stranger
let server
let received
let bots

/** A CA, and a certificate for this computer that is signed by it */
function makeCertificate(name) {
  const file = x => join(folder, `${name}-${x}`)
  const openssl = (...args) => execFileSync('openssl', args, { stdio: 'ignore' })
  writeFileSync(file('san'), 'subjectAltName=DNS:localhost')
  openssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${name}`, '-keyout', file('ca.key'), '-out', file('ca.pem'))
  openssl('req', '-newkey', 'rsa:2048', '-nodes', '-subj', '/CN=localhost', '-keyout', file('key'), '-out', file('csr'))
  openssl('x509', '-req', '-days', '2', '-in', file('csr'), '-CA', file('ca.pem'), '-CAkey', file('ca.key'), '-set_serial', '1', '-extfile', file('san'), '-out', file('pem'))
  return {
    ca: readFileSync(file('ca.pem'), 'utf8'),
    cert: readFileSync(file('pem')),
    key: readFileSync(file('key')),
  }
}

function makeBot(name) {
  const { EcoVacsAPI } = require(name)
  const api = new EcoVacsAPI('0'.repeat(32), 'NL', 'eu', 'ecovacs.com')
  const bot = api.getVacBot('user', 'ecouser.net', '00000000', 'the-login-token', {
    did: 'robot',
    class: 'yna5xi',
    resource: 'abcd',
    company: 'eco-ng',
  }, 'eu')
  bot.on('Error', () => {})
  bot.ecovacs.serverAddress = 'localhost'
  bot.ecovacs.serverPort = server.address().port
  bots.push(bot)
  return bot
}

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'ecovacs-'))
  ours = makeCertificate('ours')
  stranger = makeCertificate('stranger')
})

beforeEach(async () => {
  received = ''
  bots = []
  vi.spyOn(ecovacsCa, 'trustedCertificates').mockReturnValue([ours.ca])
  const current = tls.createServer((socket) => {
    socket.on('error', () => {})
    socket.on('data', (data) => {
      // A late message to the server of the test before this one does not count
      if (server === current) {
        received += data
      }
      // An MQTT server accepts a login with these bytes
      if (data[0] === 0x10) {
        socket.write(Buffer.from([0x20, 2, 0, 0]))
      }
    })
  })
  server = current
  await new Promise(resolve => server.listen(0, 'localhost', resolve))
})

afterEach(() => {
  bots.forEach(bot => bot.ecovacs.client.end(true))
  server.close()
  vi.restoreAllMocks()
})

afterAll(() => rmSync(folder, { recursive: true, force: true }))

describe('the certificate of ecovacs', () => {
  it('is signed by the ca that we have', () => {
    const real = new X509Certificate(readFileSync(new URL('./fixtures/mq-eu.ecouser.net.pem', import.meta.url)))
    const ca = new X509Certificate(ecovacsCa.ECOVACS_CA)
    expect(real.verify(ca.publicKey)).toBe(true)
    expect(real.checkHost('mq-na.ecouser.net')).toBeDefined()
    expect(ca.fingerprint256).toMatch(/^5F:BD:AD:FB/)
  })

  it('may also be a public one', () => {
    vi.restoreAllMocks()
    const trusted = ecovacsCa.trustedCertificates()
    expect(trusted).toContain(ecovacsCa.ECOVACS_CA)
    expect(trusted.length).toBeGreaterThan(100)
  })
})

describe.each([
  ['stable', NAME],
  ['alpha', `${NAME}/alpha`],
])('the robot connection of %s', (_, name) => {
  it('sends the login token to a server with a trusted certificate', async () => {
    server.setSecureContext(ours)
    makeBot(name).ecovacs.connect()
    await vi.waitFor(() => expect(received).toContain('the-login-token'), 3000)
  })

  it('sends nothing to any other server, and connects by itself once the right one is back', async () => {
    server.setSecureContext(stranger)
    const { ecovacs } = makeBot(name)
    ecovacs.connect()
    const error = await new Promise(resolve => ecovacs.client.once('error', resolve))
    expect(error.message).toMatch(/certificate/)
    expect(received).toBe('')

    server.setSecureContext(ours)
    await vi.waitFor(() => expect(received).toContain('the-login-token'), 4000)
  })
})
