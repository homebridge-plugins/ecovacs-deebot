'use strict';

// The connection of the older robots, which use XMPP over a TLS socket. This is the
// small part of `simple-xmpp` that the library uses, without its outdated packages.
const {EventEmitter} = require('events');
const {Client, Stanza} = require('./client');

class XmppConnection extends EventEmitter {
    connect(params) {
        this.conn = new Client(params);
        this.conn.on('close', () => this.emit('close'));
        this.conn.on('error', (error) => this.emit('error', error));
        this.conn.on('stanza', (stanza) => {
            this.emit('stanza', stanza);
            if (stanza.is('iq') && stanza.getChild('ping', 'urn:xmpp:ping')) {
                this.conn.send(new Stanza('iq', {id: stanza.attrs.id, to: stanza.attrs.from, type: 'result'}));
            }
        });
        this.conn.on('online', (data) => {
            this.conn.send(new Stanza('presence'));
            this.emit('online', data);
            const {socket} = this.conn.connection;
            if (socket) {
                socket.setTimeout(0);
                socket.setKeepAlive(true, 10000);
            }
        });
    }

    disconnect() {
        if (!this.conn) {
            return;
        }
        const stanza = new Stanza('presence', {type: 'unavailable'});
        stanza.c('status').t('Logged out');
        this.conn.send(stanza);

        const {connection} = this.conn;
        if (connection.socket && connection.socket.writable) {
            if (connection.streamOpened) {
                connection.socket.write('</stream:stream>');
                delete connection.streamOpened;
            } else {
                connection.socket.end();
            }
        }
    }
}

module.exports = new XmppConnection();
