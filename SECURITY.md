# Security

Report anything that looks like a vulnerability to security@cultifolio.com.
Please do not open a public issue for it. You will get a reply within a few
days and credit in the fix unless you would rather not.

What is in scope, and what the design promises:

- The sync server stores ciphertext only. It holds a hash of a token derived
  from the vault key and can neither read a plant name nor recover a key.
  Anything that breaks that is a vulnerability.
- Vault keys are 30 symbols (~147 bits) drawn without bias; ids and tokens
  are derived with HKDF-SHA-256; blobs are AES-256-GCM with the vault id and
  purpose as associated data. The scheme is documented at `/about/formats`.
- Of a visitor who posts nothing and does not sync, the server keeps only
  short-lived counters of requests,
  bytes stored and new vaults, keyed by your address or its network (an IPv4
  address and its /24, an IPv6 /64 and its /48). Once half a day's new-vault
  places are taken, it also records the networks that took the most of them,
  and it keeps beside each new vault the network it was counted to. All of
  these are dropped within two days, and none holds a page, a name or a
  record (`/about/how`, "What the server keeps"). There are no accounts and
  no analytics. A change that adds either is a bug.

- The collection on the device is in one of two states, the grower's choice
  (`/about/how#lock` and `/about/how#sealed`):
  - By default it is not encrypted. The collection, its photographs and
    papers, and the sync key are kept in the browser's storage as they are.
    The app lock (Settings, App lock) is then a screen over the app, not
    encryption, so reading them through developer tools or the device's
    files, lock or no lock, is as designed and out of scope.
  - With "Encrypt the collection on this device" on (Settings, under the
    lock), a random 256-bit key encrypts it with AES-256-GCM. The key is kept
    only wrapped: under a key derived from the passcode (PBKDF2-SHA-256,
    600,000 rounds, a random salt) and under a key derived from each sync key
    the device has synced with (HKDF-SHA-256). Each change's value, each
    photograph's and paper's file and thumbnail, the sync record and the fold
    snapshot are encrypted. Reading any of them from a copy of the browser's
    storage without the passcode or a sync key is a vulnerability. What is
    left in the clear by design is out of scope: each change's stamp, kind,
    record id and field name, the plant and batch numbers, and the counts and
    times these show. So is a short passcode found by trying passcodes
    against the stored wrap offline: the passcode is the protection, and it
    must be 8 characters or more.
  - A backup file is not encrypted in either state.

Out of scope: the third-party data sources the corpus is built from, and
rate limits on the public APIs it reads.
