'use strict'

var Connection = require('./lib/Connection')
var StreamParser = require('@xmpp/streamparser')

var jid = require('@xmpp/jid')
var xml = require('@xmpp/xml')
var inherits = require('inherits')

exports.SRV = require('./lib/SRV')

exports.exportCoreUtils = function (obj) {
  // core
  obj.Connection = Connection
  obj.StreamParser = StreamParser

  // jid
  obj.JID = jid.JID
  obj.parseJID = jid.parse

  // inherits
  obj.inherits = inherits

  // xml
  obj.Element = xml.Element
  // A stanza is an element at the top level, such as <iq>, <presence> or <message>
  obj.Stanza = xml.Element
}

exports.exportCoreUtils(exports)
