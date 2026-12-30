<p align="center">
   <a href="https://github.com/homebridge-plugins/ecovacs-deebot"><img alt="ecovacs-deebot" src="https://raw.githubusercontent.com/homebridge-plugins/ecovacs-deebot/latest/branding/Ecovacs-Deebot.png" width="600px"></a>
</p>

# @homebridge-plugins/ecovacs-deebot

The library that [Homebridge Ecovacs](https://github.com/homebridge-plugins/homebridge-ecovacs) uses to talk to Ecovacs Deebot and Yeedi robots.

This is a copy of [ecovacs-deebot.js](https://github.com/mrbungle64/ecovacs-deebot.js) by [Sascha Hölzel (@mrbungle64)](https://github.com/mrbungle64), who did all the hard work. Do you want to use the library in your own project? Then use the original.

## Why there is a copy

The original uses old packages with known security problems. In this copy, `npm audit` finds none.

## What is in it

| Import | Copy of |
| --- | --- |
| `@homebridge-plugins/ecovacs-deebot` | `ecovacs-deebot` 0.9.6-beta.12 |
| `@homebridge-plugins/ecovacs-deebot/alpha` | `ecovacs-deebot` 1.0.0-alpha.26 |

## What we changed

- Newer versions of `axios`, `mqtt` and `@xmldom/xmldom`.
- The connection to the robots checks the certificate of the server. Ecovacs signs it with a CA of its own, so there is a copy of that one in `stable/library/ecovacsCa.js`. This is not possible for older robots, which use XMPP: their server has a certificate that ended in 2019.
- The DEEBOT T9+ and T9 Power with class `dj8zpr` are added to 0.9.6-beta.12, as in 1.0.0-alpha.26.
- `canvas` is not installed. It is only needed to draw maps.
- `simple-xmpp` is replaced by our own small file, `stable/library/xmpp/simple-xmpp.js`. Older robots need it for their connection.
- `stable/library/xmpp/client` has the files of `node-xmpp-client` 3.2.0 that we need, without its old packages.
- `stable/library/xmpp/core` has the files of `node-xmpp-core` 5.0.9 and `reconnect-core`. The original gets one of them from GitHub and not from npm, and new npm versions refuse that.

## Licence

[GPL-3.0](LICENSE), like the original. The files in `stable/library/xmpp/client` and `stable/library/xmpp/core` are from [node-xmpp](https://github.com/xmppjs/xmpp.js) and [reconnect-core](https://github.com/juliangruber/reconnect-core), under the MIT licence.
