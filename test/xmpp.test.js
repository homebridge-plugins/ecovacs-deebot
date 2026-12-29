import { Buffer } from 'node:buffer'
import net from 'node:net'

import { Element } from 'ltx'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import xmpp from '../stable/library/xmpp/simple-xmpp.js'

/**
 * Older robots use XMPP, and few people still have one. So this talks to a small server on this computer, which answers
 * like the one of Ecovacs.
 */
const NS = 'urn:ietf:params:xml:ns:'
let server
let received
let sockets

function answer(socket, text) {
  const id = /id="([^"]+)"/.exec(text)?.[1]
  if (text.includes('<stream:stream')) {
    const features = socket.loggedIn
      ? `<bind xmlns='${NS}xmpp-bind'/><session xmlns='${NS}xmpp-session'/>`
      : `<mechanisms xmlns='${NS}xmpp-sasl'><mechanism>PLAIN</mechanism></mechanisms>`
    socket.write(`<?xml version='1.0'?><stream:stream xmlns='jabber:client' xmlns:stream='http://etherx.jabber.org/streams' id='1' from='ecouser.net' version='1.0'><stream:features>${features}</stream:features>`)
  }
  else if (text.includes('<auth')) {
    socket.loggedIn = true
    socket.write(`<success xmlns='${NS}xmpp-sasl'/>`)
  }
  else if (text.includes('<bind')) {
    socket.write(`<iq type='result' id='${id}'><bind xmlns='${NS}xmpp-bind'><jid>user@ecouser.net/r</jid></bind></iq>`)
  }
  else if (text.includes('xmpp-session')) {
    socket.write(`<iq type='result' id='${id}'/>`)
  }
}

beforeEach(async () => {
  received = []
  sockets = []
  server = net.createServer((socket) => {
    sockets.push(socket)
    socket.on('error', () => {})
    socket.on('data', (data) => {
      received.push(data.toString())
      answer(socket, data.toString())
    })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
})

afterEach(() => {
  xmpp.removeAllListeners()
  sockets.forEach(x => x.destroy())
  server.close()
})

async function connect() {
  const online = new Promise(resolve => xmpp.once('online', resolve))
  xmpp.on('error', () => {})
  xmpp.connect({
    jid: 'user@ecouser.net',
    password: '0/r/secret',
    host: '127.0.0.1',
    port: server.address().port,
  })
  return await online
}
const said = () => received.join('\n')

describe('the connection of older robots', () => {
  it('logs in, and says that it is there', async () => {
    const { jid } = await connect()

    expect(String(jid)).toBe('user@ecouser.net/r')
    const login = /<auth[^>]*>([^<]+)</.exec(said())[1]
    expect(Buffer.from(login, 'base64').toString()).toBe('user@ecouser.net\0user\x000/r/secret')
    await vi.waitFor(() => expect(said()).toContain('<presence'))
  })

  it('sends a command, and passes on what the robot says', async () => {
    await connect()
    const heard = new Promise(resolve => xmpp.once('stanza', resolve))
    const command = new Element('iq', {
      id: 1,
      from: 'user@ecouser.net',
      to: 'robot',
      type: 'set',
    })
    command.c('query', { xmlns: 'com:ctl' }).c('ctl', { td: 'GetBatteryInfo' })
    xmpp.conn.send(command)
    await vi.waitFor(() => expect(said()).toContain('<ctl td="GetBatteryInfo"/>'))

    sockets[0].write('<iq type="set" id="9" from="robot"><query xmlns="com:ctl"><ctl td="BatteryInfo"><battery power="88"/></ctl></query></iq>')
    expect((await heard).toString()).toContain('<battery power="88"/>')
  })

  it('answers a ping, as the server else thinks that nobody is there', async () => {
    await connect()
    sockets[0].write('<iq type="get" id="ping-1" from="ecouser.net"><ping xmlns="urn:xmpp:ping"/></iq>')
    await vi.waitFor(() => expect(received.at(-1)).toMatch(/<iq (?=.*id="ping-1")(?=.*to="ecouser\.net")(?=.*type="result")/))
  })

  it('says goodbye, and tells that the connection is closed', async () => {
    await connect()
    const closed = new Promise(resolve => xmpp.once('close', resolve))
    xmpp.disconnect()
    await vi.waitFor(() => expect(said()).toContain('</stream:stream>'))
    expect(said()).toContain('type="unavailable"')
    sockets[0].end('</stream:stream>')
    await closed
  })

  it('does nothing when it stops before it was connected', () => {
    delete xmpp.conn
    expect(() => xmpp.disconnect()).not.toThrow()
  })
})
