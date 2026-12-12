---
name: security-cryptography
description: "Practical cryptography for engineers: security models, hash functions and the birthday bound, stream and block ciphers, AES and DES, modes of operation (ECB, CBC, CTR, GCM, XTS), MACs and HMAC, RSA, Diffie-Hellman, DSA and elliptic curves, certificates, TLS, code signing, threshold and blind signatures, key strength and what goes wrong in implementations, based on Chapter 5 (Cryptography) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when code encrypts, hashes, signs, or derives keys, when choosing a cipher mode, padding, key length, or hash, when reviewing a crypto library call, IV or nonce handling, error messages from decryption, or TLS settings, or when the user mentions encryption, AES, GCM, ECB, HMAC, SHA, MD5, RSA, OAEP, ECDSA, Diffie-Hellman, forward secrecy, certificates, or post-quantum."
---

# Cryptography

Cryptography rarely fails because someone breaks the mathematics; it fails because engineers pick the wrong primitive, the wrong mode, a weak default, a reused nonce, a leaky error message, or a bad random number generator. Know what each primitive promises and what it does not, use vetted libraries with safe high-level APIs, and treat implementation detail (timing, errors, randomness, key handling) as where the real attacks happen. Never design your own cipher or protocol, and do not write low-level crypto code unless there is no alternative; if you must, get it reviewed and attacked by people who know the field.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Use a vetted library's authenticated encryption** (AES-GCM or ChaCha20-Poly1305 through its high-level API), and never design your own cipher, mode, or protocol.
- **Give every encryption under one key a unique nonce**, and make sure no restart, reset, or adversary can push the parties back to an old one.
- **Authenticate everything you encrypt**, because confidentiality never implies integrity; when encryption and MAC are separate, give each its own key.
- **Make every decryption failure look the same**, with one generic error and uniform timing, so the failure path cannot become a padding or MAC oracle.
- **Size keys and hashes for the whole life of the data**: 128-bit symmetric keys as the floor, hashes of at least 256 bits for collision resistance, RSA of at least 2048 bits.
- **Pad RSA with OAEP or a standard signature scheme and authenticate every Diffie-Hellman exchange**, using ephemeral keys so a later seizure cannot open past sessions.
- **Fix one current, vetted suite instead of negotiating many**: prefer TLS 1.3, and migrate off a broken hash or cipher even before anyone shows a working exploit.
- **Take randomness only from the operating system's cryptographic source**, store passwords with a memory-hard function, and keep keys in a KMS or HSM.

### Red flags

- ECB mode on anything longer than one block, or a library default you have not checked.
- Encryption without authentication: CBC or CTR with no MAC, or a stream cipher protecting structured data.
- A constant, zero, reused, or predictable IV or nonce; counters reset after restart; GCM nonces generated randomly at very high volume under one key.
- One key used for both encryption and MAC, or for several unrelated purposes.
- Decryption errors that distinguish bad padding from bad MAC, or that differ in timing.
- MD5 or SHA-1 for signatures, certificates, integrity, or evidence; hash(key, message) as a MAC; non-constant-time comparison of MACs.
- Textbook RSA, PKCS #1 v1.5 encryption, small public exponents to many recipients, RSA below 2048 bits, DH with 1024-bit or nonstandard primes.
- Unauthenticated Diffie-Hellman, negotiable key lengths or algorithms sent in clear, support for export or legacy suites.
- Homemade ciphers, protocols, or "obfuscation" presented as encryption; cipher agility added "just in case".
- Keys derived from passwords with a plain hash; keys in source code or logs; random numbers from a non-cryptographic generator.
- TLS older than 1.2, missing HSTS, disabled certificate validation, or trust in user-installed roots for server code.
- Code-signing keys held on developer laptops rather than in an HSM or managed signing service.
- Claims of security "because quantum" or based on a cipher's secrecy.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Authenticated encryption algorithm and library (AES-GCM or ChaCha20-Poly1305 via a vetted high-level API) | Calls only the high-level AEAD API; no hand-built modes | No ECB, raw CBC or CTR in the code; tampered ciphertext is rejected |
| Nonce or IV strategy per key | Unique nonce per encryption (counter or safe random size), key rotation before limits | Test that nonces never repeat across restarts; key usage limits documented |
| Hash and MAC choices | SHA-256 or better; HMAC; constant-time compare | No MD5 or SHA-1 in security uses; timing-safe comparison in place |
| Public-key algorithms and sizes | RSA at least 2048 with OAEP and standard signature padding, or ECDSA/Ed25519, X25519 | Parameters checked against current guidance; no textbook RSA |
| Key establishment and forward secrecy | Ephemeral authenticated key exchange; TLS 1.3 preferred | Handshake authenticated; downgrade to legacy suites refused |
| Randomness source | OS cryptographic RNG only | No `Math.random` or seeded PRNG in key, token, or nonce generation |
| Decryption error handling | One generic error, uniform timing | Padding and MAC failures indistinguishable from outside |
| Password storage and key derivation | Argon2id (or scrypt/bcrypt) with per-user salt; HKDF for derived keys | Parameters stored with hash; no fast hash for passwords |
| Key storage and code signing | Keys in KMS or HSM, never in source; signing in a managed pipeline | Secret scanning; signing key access logged and restricted |
| Post-quantum plan | Inventory of RSA/ECC uses for long-lived data; hybrid KEM where supported | Inventory reviewed; crypto agility limited to vetted, versioned suites |

## Vocabulary and the three levels

- Cryptography designs ciphers, cryptanalysis breaks them, cryptology covers both. Plaintext goes in, ciphertext comes out.
- Building blocks: block ciphers, stream ciphers, hash functions. Symmetric (shared-key) ciphers use one key both ways; asymmetric (public-key) ciphers use a key pair. A digital signature is a special asymmetric primitive.
- Work at three levels: the intuitions (what a primitive is for), the mathematics (models and proofs that tidy constructions up), and cryptographic engineering (the libraries, the defaults, and the record of what went wrong). Most practical failures sit at the third level.
- Libraries often expose unsafe defaults. Old platform APIs nudged developers towards electronic codebook mode; check every default before trusting it.

## Lessons from historical ciphers

- **Substitution ciphers** (Caesar, keyword alphabets) fall to letter-frequency analysis with a few hundred letters of ciphertext, less with probable words. A shifted alphabet still got a Mafia boss caught in 2006. Lesson: an obscure scheme is not a secure one.
- **Vigenère** (repeating key) falls once repeats in the ciphertext reveal the key length (Kasiski); then each position is a simple substitution. Lesson: any periodic reuse of key material leaks structure.
- **One-time pad**: a truly random key as long as the message, used once, gives perfect secrecy (Shannon: only possible with as many keys as plaintexts, all equally likely). The price is total lack of integrity: an attacker who knows or guesses the plaintext can flip it to any other message of the same length. Lesson: confidentiality never implies integrity.
- **Keystream reuse** (Venona): when Soviet one-time tape was reused, the two ciphertexts combined into the combination of two plaintexts, and natural-language redundancy let analysts recover both. Lesson: never reuse a keystream; this is the root of every nonce-reuse bug.
- **Playfair** (a two-letter block cipher) looks random but a one-letter change in input often changes only one letter of output, so the table can be rebuilt. Lesson: a block cipher needs diffusion; one input bit change should flip about half the output bits.
- **Block replay and cut-and-paste**: if a field (an account number, an amount) always encrypts to the same ciphertext under one key, an attacker splices blocks from different messages into a valid forged one. Lesson: multi-block messages need chaining and integrity, not just a strong block cipher.
- **Banking test keys and code books**: code books shortened and hid telegraph payments but did not authenticate them; a clerk could swap the code word for one amount with another. Banks added one-way test keys (sums of table entries over amount, date, currency). They were cryptographically weak yet adequate for a century because procedures and logs backed them up. Lesson: fit the strength to the threat and the surrounding controls.
- **One-time algebraic authentication**: with a fresh key per message, a simple linear tag modulo a large prime gives forgery odds as low as a random guess, even against unlimited computation. This universal-hash idea sits inside GCM and nuclear command codes.

## Security models

- **Perfect secrecy**: given the ciphertext, every plaintext of that length is equally likely (only the one-time pad achieves it).
- **Concrete security**: count the attacker's work. A scheme is (t, ε)-secure when an attacker working for time t succeeds with probability at most ε. The largest real computation (Bitcoin mining) solves about a 68-bit puzzle every ten minutes; an 80-bit key would take it about a month; 128 bits is out of reach for any foreseeable attacker. Use 128-bit symmetric keys as the floor.
- **Indistinguishability and semantic security**: the attacker cannot tell apart the encryptions of two equal-length messages of her choice, and learns nothing from a ciphertext even with side information and a decryption oracle for other ciphertexts. Proofs are reductions: breaking the construction would break a primitive we already trust. Note that ciphers usually do not hide length; pad if length leaks matter.
- **Random oracle model**: model a primitive as a box that returns fresh random answers for new queries and repeats old answers for old ones. A primitive is pseudorandom if no efficient test can tell it apart from that box.

## Hash functions (random functions)

- A hash maps any input to a fixed-length output. Uses: password storage (historically), forensic file fingerprints, timestamping and commitments, Merkle trees, MACs, key updating.
- Properties: **one-wayness** (finding an input for a given output takes about 2^(n-1) tries), **no leakage** about any part of the input, **second-preimage resistance**, and **collision resistance**.
- **Birthday bound**: collisions appear after about 2^(n/2) samples, not 2^n. Apply it everywhere: a biometric with one-in-a-million false matches will produce a colliding pair once roughly a thousand people are enrolled, so it can verify a claimed identity but not identify people in a population of thousands.
- Collisions do not matter where the attacker must answer a fresh, non-repeating challenge (short responses are fine in challenge-response), but they matter for signatures: an attacker prepares two colliding messages, gets the innocent one signed, and swaps in the other.
- For collision resistance use at least a 256-bit output (SHA-256, SHA-512, SHA-3). Shorter outputs may do only where the threat is a second preimage of an externally fixed value.
- History to remember: MD4 collisions 1998; MD5 collisions 2004, now cheap even for meaningful, format-compliant documents such as certificates; SHA-1 collision published 2017, chosen-prefix collisions in 2020 make certificate forgery affordable. SHA-2 (2002) and SHA-3 (Keccak, 2015) are the standards.
- Whether a known collision breaks a given system is subtle (forensic hashes and bank MACs backed by logs are hard to exploit), but a broken hash still carries **certificational risk**: a court acquitted a speeding driver because no expert would vouch for MD5. Migrate away from broken hashes even when no exploit is obvious.
- A hash can be built from a block cipher by feeding message blocks into the key input and feeding the previous value forward (Davies-Meyer). This needs a block of at least 128 bits (birthday bound) and a cipher that resists chosen-key and related-key attacks. Treyfer, a tiny microcontroller cipher, was fine for encryption and MACs but useless for hashing because keys that leave an input unchanged are easy to find (from the 2nd edition).
- **HMAC**: do not compute a MAC as hash(key, message); use HMAC (two nested keyed hashes with different key variants, FIPS 198-1), which also blunts weaknesses in the underlying hash.
- **Commitments and timestamping**: publish or timestamp a hash to prove you held a document at a date without revealing it. Collisions do not break this because the attacker would need the colliding pair at commit time.
- **Merkle trees** hash many items into one root; used in code signing (verify parts lazily), blockchains, and hash-based one-time signatures such as Lamport's, which Merkle extended to many keys under one public root.
- **Key updating** (replace the key with its hash at agreed times) gives backward security: a stolen key does not open past traffic. **Autokeying** (hash the key with exchanged messages) recovers security as soon as the parties exchange one message the attacker missed. Diffie-Hellman gives a stronger form that recovers even when the message is observed.

## Stream ciphers (random generators)

- A stream cipher expands a short key into a long keystream that is combined with the data (usually by XOR). The keystream must be unpredictable, not merely pass statistical tests.
- Two systemic weaknesses: **keystream reuse** (attack in depth) and **no integrity** (an attacker who knows a field, say the amount at a fixed offset, can rewrite it, turning a $500 transfer into $500,000).
- Use a key plus a unique **IV or nonce** (sequence number or protocol-derived), and make sure an adversary cannot push the parties into reusing an old one. Always add a MAC.

## Block ciphers (random permutations)

- A block cipher is a keyed family of pseudorandom permutations on fixed-size blocks; shorter input must be padded.
- Attack models: known plaintext, chosen plaintext, chosen ciphertext, chosen plaintext/ciphertext (a "lunchtime attack" by someone briefly at an unattended device), and related-key attacks (a concern when the cipher builds a hash). Goals: forgery or key recovery.
- Read every published attack for its model and its cost before reacting. Differential (2^47 chosen texts) and linear (2^43 known texts) attacks on DES were scientifically major but practically irrelevant; they were **certificational**. Still, certificational attacks erode confidence and sometimes grow into practical ones.
- Chosen-plaintext attacks are more common than people expect: US analysts confirmed that the Japanese target "AF" was Midway by having Midway report a broken water condenser in clear and waiting for the Japanese report on it.

## How block ciphers are built

- Shannon: combine **confusion** (mixing in key) and **diffusion** (spreading each input bit across the output) over many rounds. Substitution-permutation (SP) networks do this with small S-boxes and linear mixing layers.
- Three requirements: a wide enough block (a 16-bit block falls to a dictionary after a few hundred blocks by the birthday bound; use 64 bits at the very least, 128 normally), enough rounds (too few and S-boxes can be read off by tweaking inputs), and well-chosen S-boxes (a bad one can pass a bit straight through).
- **Linear cryptanalysis** chains linear approximations of S-boxes; a relation holding with bias 1/M needs about M² known texts. **Differential cryptanalysis** chains input-difference to output-difference probabilities and needs chosen texts. **Impossible differential** attacks use differences that never occur (Enigma never encrypted a letter to itself). A cipher counts as secure against these when the texts needed exceed the texts that exist.
- Designers trade per-round strength against speed and analysability, and add rounds beyond what known attacks need, because attacks only improve. No proof covers attacks not yet invented.
- **AES** (Rijndael): SP-network, 128-bit block, 128/192/256-bit keys, 10/12/14 rounds; one algebraic byte S-box, row shifting and column mixing give full avalanche after two rounds. The best key-recovery (biclique) attacks save only a bit or two over brute force; related-key attacks need unrealistic conditions. Real attacks on AES are implementation attacks: cache-timing and power analysis. Use hardware AES instructions where available.
- Do not offer several ciphers "in case AES breaks". Pluggable cryptography adds a negotiation protocol whose failure risk far exceeds the risk of a practical attack on AES; algorithm negotiation has repeatedly been the thing that broke. Prefer AES over national alternatives (GOST, Camellia) and over stronger-but-less-implemented designs (Serpent, Twofish).
- **Feistel ciphers** split the block in halves and alternate round functions; decryption runs the same rounds in reverse, so round functions need not be invertible. Luby-Rackoff: with random round functions, three rounds give a pseudorandom permutation under chosen plaintext and four under chosen plaintext and ciphertext, so four rounds of a trusted keyed hash make a block cipher.
- **DES**: Feistel, 64-bit block, 56-bit key. Its weakness is key length: a distributed search found a key in 1997, EFF's $250,000 Deep Crack did it in days in 1998, a $10,000 FPGA machine in about a week by 2006, a large botnet in hours today. Its design was shaped by the NSA, which knew differential cryptanalysis by the early 1970s.
- **Triple-DES** (encrypt-decrypt-encrypt with independent keys; equal keys give single-DES compatibility) remains serviceable in payment systems tied to 8-byte blocks. **Whitening** (XOR keys before and after, as in DESX) raises keysearch cost cheaply and underlies XTS.

## Modes of operation

- **ECB** (each block encrypted independently) leaks patterns: repeated plaintext blocks give repeated ciphertext (the famous ECB-encrypted penguin stays recognisable). An old corporate email system used DES-ECB with a password-derived key, so the encrypted all-zeros block let attackers precompute a dictionary and read mail at sight. ECB also allows cut-and-splice across block boundaries. Use it only for single-block operations such as wrapping one key or a PIN block, and only when you know why.
- **CBC** chains each plaintext block with the previous ciphertext and starts from an IV; it hides patterns but provides no integrity (an attacker can garble two blocks wherever she likes) and needs padding. A server that reveals bad padding, by message or by timing, gives a **padding oracle** (Vaudenay, 2002) that decrypts whole messages; variants hit SSL, IPsec, and TLS through 2016. After about 2^(n/2) blocks CBC starts to repeat, so 64-bit-block ciphers limit how much data one key may protect.
- **Counter (CTR) mode** encrypts an incrementing counter to make keystream; it parallelises, has a full 2^n cycle, but inherits every stream-cipher weakness: never reuse a counter or IV under one key, and always authenticate.
- **Legacy OFB and CFB**: OFB cycles back after about 2^(n/2) blocks (a real limit with 64-bit blocks on fast links); CFB self-synchronises after bit loss but costs one cipher call per bit and amplifies errors. Leave synchronisation and error correction to the link layer.
- **MACs from block ciphers**: CBC-MAC keeps only the last block and is secure for fixed-length messages; for variable-length messages use CMAC so a MAC cannot be extended. Some legacy systems truncate the MAC to half a block.
- **Encrypt and MAC separately only with separate keys**: the old practice was a MAC with one key, then CBC encryption with another; using the same key for both voids the integrity guarantee (from the 2nd edition). In CCM, the counter values must never coincide with the MAC's IV; the standard's formatting rules enforce this (from the 2nd edition).
- **GCM** (NIST 2007) is the default for authenticated encryption of bulk data: counter-mode encryption plus a universal-hash tag over a 2^128 field, one block-cipher call per block, parallelisable, incrementally updatable. Its security holds only while IV/key pairs are never reused. Output is ciphertext plus IV plus a tag (typically 128 bits each). **CCM** (counter plus CBC-MAC, used in Bluetooth) costs twice as much and cannot be parallelised.
- **XTS** is for disk encryption where ciphertext must stay the same length as plaintext: a codebook mode whitened by a per-sector, per-block tweak, so swapped blocks decrypt to garbage. It does not authenticate; add checks at a higher layer.
- Current note: ChaCha20-Poly1305 is the common alternative to AES-GCM where AES hardware is absent; nonce-misuse-resistant AEAD (AES-GCM-SIV) suits cases where unique nonces are hard to guarantee.

## Public-key encryption and signatures

- **Trapdoor one-way permutation**: anyone can compute it, only the holder of the trapdoor can invert it. A public-key encryption scheme generates a key pair from randomness; the public key must not reveal the private one. Real encryption is **randomised** so that encrypting the same message twice gives different ciphertexts; otherwise an attacker checks guesses of the plaintext.
- **Digital signatures**: only one principal can sign, anyone can verify. Schemes are deterministic or randomised and may or may not support message recovery (recovery saves bandwidth, as in postal-meter indicia). Normally hash the message first, which requires a collision-resistant hash.
- **RSA** rests on factoring: public modulus N = pq and exponent e; private key from p and q. Records: RSA-250 (829 bits) factored in 2020 at about 2,700 core-years. Assume 1024-bit moduli are within reach of major agencies; use at least 2048 bits, 3072 for long-lived secrets.
- Never use raw ("textbook") RSA. It is multiplicatively homomorphic (products of plaintexts map to products of ciphertexts and of signatures), deterministic (small message sets can be precomputed and recognised), and fragile with small exponents sent to many recipients, short or related messages, and many other edge cases. Use **OAEP** padding (PKCS #1) for encryption; for signatures, sign a hash with a standard padding scheme, optionally adding a timestamp or randomness.
- **Bleichenbacher's attack** (1998) decrypted and forged RSA in SSL 3.0 by sending crafted ciphertexts and watching which ones produced padding errors. Fault attacks are just as dangerous: a computation that is wrong modulo one prime factor reveals the factorisation, whether the fault is induced in the device or planted in the chip. Malformed keys and padding have also been used for buffer overflows.
- **Discrete logarithms**: exponentiation modulo a large prime is a one-way homomorphism. One-way commutative encryption (the double-padlock protocol) works with exponentiation but not with XOR, where combining the three messages cancels both keys.
- **Diffie-Hellman** gives two parties a shared secret from public values. With long-term keys it acts like a phone-book public-key system; with fresh ephemeral values per session it provides forward and backward security: an attacker who knew all stored keys beforehand, or seizes the machines later, still cannot read the session, provided random numbers were unpredictable, no malware remained, and session secrets were destroyed.
- Unauthenticated Diffie-Hellman falls to a **middleperson** who runs one exchange with each side. Authenticate the exchange: sign the messages, or have users compare a short hash of the key (as on secure phones). Bluetooth's **KNOB** attack forced one-byte keys because key-length negotiation ran in clear; all compliant chips before 2018 were vulnerable. Choose parameters carefully: commonly used 1024-bit primes are within reach of a national agency (the open record in 2019 was 795 bits).
- **ElGamal and DSA**: randomised signatures built from a per-message secret k. Hash the message (SHA-256 by default) so the algebra cannot be used to forge, and pick p and g properly. DSA defaults to a 2048-bit p and 256-bit q. **ECDSA** is the common modern variant (cryptocurrencies, bank cards).
- **Elliptic curves** give the same primitives with less computation and shorter keys, which suits constrained devices. Some curves support pairings, enabling **identity-based** schemes where a central authority derives your private key from your name; that is neat but costly when names and organisations change, and the authority can read everything.
- **Special-purpose primitives**: **threshold cryptography** splits a signing or decryption key so any k of n holders must cooperate (vote-based servers, wallet rules such as two of seven directors). **Blind signatures** let a signer sign without seeing the message (anonymous digital cash, anonymous credentials, attestation, voting); digital cash failed because banks and regulators do not want anonymous payments. Remote attestation designs in which one compromised device breaks the whole ecosystem show the risk of shared anonymous credentials.

## Certificates, TLS, and other public-key protocols

- A **certification authority** signs a binding of name, validity period, keys, and sometimes attributes, so only the CA's verification key must be distributed securely.
- Certification is hard: naming is hard; the real question is usually authorisation (clearance, credit limit, role), not identity; compliance costs get dumped on users; browsers trust hundreds of CAs equally and many states can coerce at least one (Iran's DigiNotar compromise in 2011, Kazakhstan's mandated interception certificate in 2019); revocation is unreliable.
- Public-key protocols are harder than they look. The Denning-Sacco key-transport protocol (signed timestamp and session key, encrypted to the recipient) let the recipient re-encrypt the signed packet to a third party and impersonate the sender while the timestamp stayed valid; the flaw went unnoticed for twelve years. Bind the recipient's identity inside what is signed, and use formal analysis (from the 2nd edition).
- Users struggle to understand and manage certificates when they are not a direct copy of a familiar manual control (from the 2nd edition).
- **TLS**: client and server exchange nonces, the client checks the server's certificate chain to a root, a pre-master secret is established, keys are derived by hashing it with the nonces, and both sides send a MAC over the whole handshake. Its idealised design was formally verified, yet more than a dozen serious attacks followed: export-grade 40-bit ciphersuites enabled **downgrade attacks**; Bleichenbacher-style timing and error oracles; CBC and padding exploits. Fixes came via TLS 1.1, 1.2 (SHA-256, authenticated encryption), browsers refusing obsolete suites, **Strict Transport Security**, shorter certificate lifetimes, and certificate transparency.
- **TLS 1.3** (2019) dropped backwards compatibility and old ciphers and makes ephemeral Diffie-Hellman mandatory, so passive interception for compliance monitoring no longer works; monitor at endpoints instead. Configure TLS 1.3, with 1.2 only as a fallback using AEAD suites.
- **Code signing** is not simply embedding a verification key: platforms tie it to secure boot and trusted hardware, use it to control app distribution, fight jailbreakers with obfuscation, keep signing keys in HSMs that have their own failure modes, and face legal coercion of CAs. It is hardest when the user is the adversary.
- **PGP/GPG** avoids CAs by manual key exchange and is used by CERTs and researchers; the classic usability study found only four of twelve motivated users could send encrypted mail correctly. Do not rely on users to drive key management.
- **QUIC** (UDP-based, faster session setup, survives network changes via an encrypted address cookie) raises a tracking concern if servers issue per-client keys. Be wary of vendors replacing open standards with their own.
- Current note: QUIC is now standardised (RFC 9000, 2021) and carries HTTP/3; it uses TLS 1.3 for its handshake.

## Key strength and the quantum question

- Asymmetric schemes need roughly twice the size of a symmetric key for equal strength; a 256-bit elliptic curve key is about as strong as 128-bit AES. Factoring and discrete-log schemes need 3072-bit keys for top-secret protection because of the number field sieve, so elliptic curves are faster.
- Progress in factoring came about equally from hardware and algorithms (from the 2nd edition). Plan key lengths for the whole life of the data, not for today.
- Shor's algorithm would make factoring and discrete logs easy on a large quantum computer. Anderson is sceptical that such machines will threaten real systems and of quantum key distribution's value, and treats "secure because quantum" claims with suspicion. A better algorithm for elliptic-curve discrete logs is the more plausible threat.
- Fallbacks exist: post-quantum algorithms, hash-based signatures, and redesigning many protocols around symmetric, Kerberos-style key distribution.
- Current note: NIST published its first post-quantum standards in 2024: ML-KEM (FIPS 203) for key establishment, ML-DSA (FIPS 204) and SLH-DSA (FIPS 205) for signatures. Hybrid key exchange (X25519 plus ML-KEM) is already deployed in major browsers and TLS libraries. Inventory where long-lived confidential data relies on RSA or ECC, because harvested traffic can be decrypted later.

## What actually goes wrong

- Few modern attacks are cryptanalysis. Historic exceptions came from keys kept short by export controls or poor design (car remote keys, door locks, phones, copyright protection).
- **Bad randomness**: a NIST elliptic-curve generator with an NSA backdoor; RSA keys sharing prime factors (about 1 in 172 IoT certificates in 2020, rising); predictable seeds. Use the operating system's cryptographic random source and never seed your own generator from time or process IDs.
- **Side channels**: timing, cache, power analysis, and error messages leak keys and plaintext. Use constant-time library code and uniform error responses.
- **Integration**: crypto must work with access control and physical security and stay robust when components fail or are pushed to fail.
- **Unsafe library defaults**: ECB, unauthenticated CBC, static IVs. Choose high-level authenticated-encryption APIs.
- Current note: for password storage use a memory-hard function such as Argon2id (or scrypt or bcrypt), never a plain or fast hash; for key derivation from a shared secret use HKDF.

## Related

- `../Protocols/protocols.md` — the protocols crypto protects, and how they fail even with sound primitives.
- `../AccessControl/accessControl.md` — TPMs, secure boot, and hardware roots of trust that hold keys.
- `../DistributedSystems/distributedSystems.md` — naming and the certificate-binding problem.
- `../../InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — HSM APIs, Signal, Tor, cryptocurrencies, enclaves.
- `../../InDepth/SideChannels/sideChannels.md` — timing and power analysis that break real implementations.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — TLS deployment, PKI, certificate transparency, SSH, DNSSEC.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — triple-DES, PIN encryption, and MACs in payments.
- `../../InDepth/NuclearCommandAndControl/nuclearCommandAndControl.md` — unconditionally secure authentication codes.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — the Crypto Wars and export controls behind many weak keys.
