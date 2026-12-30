'use strict'

const tls = require('node:tls')

/**
 * The certificates that a robot connection (MQTT, mq-*.ecouser.net) may be signed with.
 *
 * The servers of Ecovacs send a certificate for *.ecouser.net that is signed by their own "ECOVACS CA", and they do not
 * send that one along. Nobody else knows it, so the normal check always failed, and it was turned off. Then anybody
 * between the user and Ecovacs could act as the server and read the login token.
 *
 * Where this copy comes from: it is the one in https://github.com/jimmyp/client.py/pull/3. That it is the real one does
 * not depend on them: the certificate that all of mq-eu, mq-na, mq-as, mq-ww and mq (China) send is signed with its key
 * (looked at on 2026-12-30). The notes of https://github.com/Dahrkael/eco-sunshine say that the app of Ecovacs has this CA
 * built in too, so they probably cannot replace it easily.
 *
 * - valid until: 2121-10-22 (the certificate of the servers itself: 2035-07-21, and a new one is fine)
 * - sha256: 5F:BD:AD:FB:97:45:7E:60:F9:AC:6B:49:82:C3:A9:98:D5:D2:92:04:3B:CD:7D:83:2E:D7:89:74:97:FC:49:AC
 *
 * Not for the older robots, which use XMPP (msg-*.ecouser.net): those servers send a certificate that ended in 2019, so
 * no check can accept it.
 */
const ECOVACS_CA = `
-----BEGIN CERTIFICATE-----
MIIDijCCAnICCQDbTqFfouQAaDANBgkqhkiG9w0BAQsFADCBhTELMAkGA1UEBhMC
Q04xEDAOBgNVBAgMB0ppYW5nU3UxDzANBgNVBAcMBlN1WmhvdTEQMA4GA1UECgwH
ZWNvdmFjczEMMAoGA1UECwwDaXRjMR4wHAYJKoZIhvcNAQkBFg9yZDRAZWNvdmFj
cy5jb20xEzARBgNVBAMMCkVDT1ZBQ1MgQ0EwIBcNMjExMTE1MDU0NzAwWhgPMjEy
MTEwMjIwNTQ3MDBaMIGFMQswCQYDVQQGEwJDTjEQMA4GA1UECAwHSmlhbmdTdTEP
MA0GA1UEBwwGU3VaaG91MRAwDgYDVQQKDAdlY292YWNzMQwwCgYDVQQLDANpdGMx
HjAcBgkqhkiG9w0BCQEWD3JkNEBlY292YWNzLmNvbTETMBEGA1UEAwwKRUNPVkFD
UyBDQTCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBALMxIQbR1cjaUD2K
g7KdybCFygud+XjISWhnJvbEjoFYCTVgwqMkqGJr3lLsOsrWzs3c8EhsNJrlanHG
TeMYUqy7BgofBj2kHEnj68iFT2XWjAn9w6E6ruvcFZ4vHawaaEQy8e1gkzLvMGx9
nCGCXR9m9f6Bo0ZmK+3A+AT4AOGntC38SB0DbDoN9bCED9/4Fjgg6uiPGKEz/0+5
R9ywCzNT+5YxXSclOjW0cF8KhVLGzMAfEcuV52BNN5UFt8imylUtnO9ZhHUc83MN
mn9d7ltAivhCi+cJefdyVWaSmZ3/BAwmetR8l9ZkW8wh8r1gOBX+Nzw5tcl9DG/t
0V6fAxMCAwEAATANBgkqhkiG9w0BAQsFAAOCAQEAA9k9BDBSvtGA8NRxNkp2ZecR
3N7gG5ddoASILg1xH4OkuxbMeXSQE2Jhd+fiYHbYKOjjeEY4YokkYwo8ChtdVpTT
lLGZKcyrJr5q4iPGzmeBc1RV39hjIXwaAlHMGr41NRiCMdIoiawBkuIaQcnaagpn
KNJMTgJt1hzq4HNmJlrxVn7pSdkr07Azh3LINiOolmdusIgsLckiJh/gcq50KTPj
CCiPTAPGSUYOsm6ya3Ek6MixI+OGwcw82+w2tN5hVh/rkfuG/0i8hbn0nCnEw6uB
J6LuqStSk+EdP6ljAWXoVlSqkV7gwUjGuPgqTmPl5wVI9T2ZM/Vwg+kguiddNQ==
-----END CERTIFICATE-----
`.trim()

/** The CA of Ecovacs, and the public ones, for if they ever change to one of those */
function trustedCertificates() {
  // The first also has the ones that the user added with NODE_EXTRA_CA_CERTS, but needs Node 22.15
  const known = tls.getCACertificates?.('default') ?? tls.rootCertificates
  return [...known, ECOVACS_CA]
}

module.exports = { ECOVACS_CA, trustedCertificates }
