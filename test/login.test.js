import { Buffer } from 'node:buffer'
import { constants as crypto, generateKeyPairSync, privateDecrypt } from 'node:crypto'
import { createRequire } from 'node:module'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * A login with the password can make Ecovacs ask for an emailed code again, so
 * the session has to be renewed without it.
 */
const require = createRequire(import.meta.url)
const { EcoVacsAPI, AccountSessionRejected } = require('@homebridge-plugins/ecovacs-deebot/alpha')

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const decrypt = text => privateDecrypt({ key: privateKey, padding: crypto.RSA_PKCS1_PADDING }, Buffer.from(text, 'base64')).toString()

let logins
let sessionEnded

beforeEach(() => {
  logins = []
  sessionEnded = false
  const proto = EcoVacsAPI.prototype
  vi.spyOn(proto, 'callVerificationApi').mockImplementation(async (path, params) => {
    if (path === 'common/getConfig') {
      return [
        {
          key: 'PUBLIC.KEY.CONFIG',
          value: JSON.stringify({
            publicKey: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
          }),
        },
      ]
    }
    logins.push([
      path,
      decrypt(params.encryptPwd),
    ])
    return { uid: 'account-uid', accessToken: 'account-token' }
  })
  vi.spyOn(proto, 'callUserAuthApi').mockImplementation(async function () {
    return this.handleAuthResponse(sessionEnded
      ? { code: '0004', msg: 'expired' }
      : {
          code: '0000',
          data: { authCode: 'code' },
        })
  })
  vi.spyOn(proto, 'callPortalApi').mockImplementation(async () => ({ token: 'robot-token', userId: 'portal-uid', last: 604800000 }))
})

afterEach(() => vi.restoreAllMocks())

const makeApi = () => new EcoVacsAPI('0'.repeat(32), 'NL', 'eu', 'ecovacs.com')

describe('the login of alpha', () => {
  it('can be used again later without the password', async () => {
    const first = makeApi()
    await first.connect('a@b.c', 'the password')
    expect(logins).toEqual([
      ['user/login2', 'the password'],
    ])

    const later = makeApi()
    await later.restoreAccountSession(JSON.parse(JSON.stringify(first.getAccountSession())))
    expect(later.user_access_token).toBe('robot-token')
    expect(later.uid).toBe('portal-uid')
    expect(logins).toHaveLength(1)
  })

  it('says so when ecovacs does not accept that any more', async () => {
    const first = makeApi()
    await first.connect('a@b.c', 'the password')
    sessionEnded = true
    await expect(makeApi().restoreAccountSession(first.getAccountSession())).rejects.toBeInstanceOf(AccountSessionRejected)
  })
})
