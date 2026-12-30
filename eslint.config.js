const { antfu } = require('@antfu/eslint-config')

module.exports = antfu({
  // The code of others stays as it is, so that it can be compared with the original
  ignores: [
    'stable/**',
    'alpha/**',
    '!stable/library/ecovacsCa.js',
    '!stable/library/xmpp',
    '!stable/library/xmpp/simple-xmpp.js',
  ],
  typescript: false,
})
