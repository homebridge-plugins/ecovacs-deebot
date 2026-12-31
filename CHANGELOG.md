# Change Log

All notable changes to `@homebridge-plugins/ecovacs-deebot` will be documented in this file.

## v1.0.2 (Pending Release)

### Changed

- docs: add a logo to the readme
- chore(github): let Dependabot check for updates once a month, with small updates together
- chore(deps): bump debug from 2.6.9 to 4.4.3 (#2)
- chore(deps): update chalk to v6, and load it in the way it needs
- chore(deps): update the xmpp packages, and use them in the new way
- fix: check the certificate of the ecovacs server before the login token is sent to it
- feat: update the copy of 1.0.0-alpha to alpha.26, which renews a login without the password
- feat: add the deebot t9+ and t9 power with class dj8zpr
- fix: keep the maps of a robot apart from other data in the library
- fix: read long messages from a robot without a delay
- refactor: remove a part of the xmpp client that nothing uses
- test: do not count a late message from the test before
- chore(deps): update the antfu eslint config to v11, with the rules of the plugins
- ci: check that the changelog lists each commit, like in the plugins
- chore: use the same scripts as the plugins
- chore(deps): dependency updates

## v1.0.1 (2026-12-29)

### Changed

- fix: get every package from npm, so that new npm versions can install the library

## v1.0.0 (2026-12-29)

### Changed

- feat: copy both versions of `ecovacs-deebot`, without packages that have known security problems
