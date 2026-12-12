---
name: security-protocols
description: "Security protocols and how they fail: protocol notation, threat-model assumptions, replay and grabber attacks on static codes, nonces (random, counter, timestamp), key diversification, challenge-response, two-factor one-time-password devices, middleperson and relay attacks (MIG-in-the-middle, keyless car entry, real-time phishing), reflection attacks, message manipulation, environment drift, chosen-protocol attacks and key reuse across applications, trust-on-first-use pairing, key distribution with a trusted third party, Needham-Schroeder, Kerberos, OAuth and OpenID Connect, practical key management, and design assurance with BAN logic, formal verification and robustness principles, based on Chapter 4 (Protocols) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing or reviewing an authentication or pairing flow, token or session scheme, API signing, IoT or device unlock, webhook verification, one-time codes, SSO or OAuth integration, key distribution or rotation, or when the user mentions replay, nonce, challenge-response, man-in-the-middle, relay attack, Kerberos, OAuth, TOFU, key derivation, or protocol verification."
---

# Protocols

A security protocol is the set of rules principals (people, phones, servers, card readers, car keys) follow to establish trust: authenticate a claim, prove possession of a credential, set up keys, or authorise a transaction. Protocols are where cryptography meets access control, and they fail far more often than the ciphers inside them. Every protocol rests on assumptions about the threat; evaluate any protocol by asking two questions: is the threat model realistic, and does the protocol actually handle it? Then keep asking as the environment changes, because the most damaging failures come from assumptions that quietly stopped being true. Do not design your own protocols for anything that matters; use published, peer-reviewed designs and get a specialist to review how you apply them.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Write down each protocol's threat assumptions**, including who could be an insider, and re-check them whenever deployment, business structure, or the value at stake changes.
- **Prove freshness in every authenticated message** with a random nonce, counter, or timestamp, choosing knowingly which replays and resynchronisation failures each mechanism leaves open.
- **Derive each device key from its identity under a master key held in an HSM**, so one extracted key clones only one device.
- **Bind the response to both parties' names, the channel, and for high-risk actions the transaction content**, so reflected, relayed, or spliced messages fail.
- **Use distance bounding or an explicit local user action where presence matters**, because challenge-response proves someone holds the key, not that they are nearby.
- **Give each application and purpose its own keys**, and decide deliberately before another service builds its authentication on yours.
- **Plan the key lifecycle before building**: generation, lifetimes and expiry, destruction, spare keys for future functions, pairing reset, and a designed recovery from compromise.
- **Use published, analysed protocols** such as TLS 1.3 and OpenID Connect, with messages that state every important field explicitly and parse only one way.

### Red flags

- A device or API authenticates with a static code, serial number, or unchangeable password.
- Messages carry no nonce, counter or timestamp, or the verifier does not check that it is new (webhook signatures without timestamp and replay window, signed URLs without expiry).
- Counters with small range, generous resynchronisation windows, or wraparound.
- Device keys derived from readable identifiers, from short values padded out, or by XOR with a master key; one global master key in field devices.
- Challenge-response or one-time codes treated as proof of presence or proximity, with no distance bounding or channel binding.
- Mutual authentication with a shared key and responses that do not name the responder.
- Authentication of the user but not of the transaction content for payments or other high-risk actions.
- The same key, token, or signing device used for more than one application or purpose.
- Another service's security (SMS, email, social login) adopted as your root of trust without review.
- Session or ticket keys with no expiry or revocation path; tickets that depend on clocks nobody monitors.
- Login built on raw OAuth access tokens instead of OpenID Connect; missing PKCE or state checks; overly broad scopes.
- Pairing that trusts the first key with no reset and no protected pairing window.
- A homegrown handshake or message format with ambiguous fields or context-dependent meaning.
- Key generation, rotation, destruction and compromise recovery left undocumented.
- Assumptions about where equipment runs (trusted premises) that no longer match where it is deployed.
- Data shared identically with all customers that one customer can redistribute.
- Reliance on a formal proof without checking what lies outside the verified model.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Threat model and assumptions for each protocol | Written assumptions in the design record, including where devices run and who can be an insider | Review re-checks assumptions whenever deployment or business context changes |
| Freshness mechanism (random nonce, counter, timestamp) | Nonce or timestamp in every authenticated message; replay cache or monotonic counter; bounded clock skew | Replay tests: duplicate, stale, reordered and wrapped messages are rejected |
| Key hierarchy and diversification | Per-device and per-purpose keys derived with a proper KDF from a protected master key in an HSM or KMS | Review shows no global field keys, no XOR derivation, no short seeds |
| What the authentication binds | Identities of both parties, the channel, and for high-risk actions the transaction content | Tests for reflection, relay and cut-and-paste; transaction tampering is detected |
| Proximity requirements | Distance bounding or explicit user action where presence matters | Relay test with an extended channel fails to unlock |
| Second factor and phishing resistance | Origin-bound credentials (passkeys) or transaction signing for high-value actions | Simulated real-time phishing proxy cannot complete login or payment |
| Key separation across applications | Distinct keys and contexts per application; no signing of opaque data supplied by third parties | Review that no key or token is shared across purposes |
| Delegation and SSO | OpenID Connect for login; OAuth with PKCE, minimal scopes, short-lived tokens, revocation | Tests for token replay, scope escalation, and redirect manipulation |
| Pairing | Reset to factory state; local or physical pairing step; short pairing window | Tests that a device paired to the wrong peer can be reset and re-paired |
| Key lifecycle | Generation, rotation, expiry, destruction and compromise recovery procedures; spare capacity for future functions | Rotation and revocation exercised in tests and runbooks |
| Protocol choice and assurance | Use TLS 1.3 and published protocols; no homegrown handshakes; unambiguous message encoding | Specialist review; formal or model-based analysis for custom flows; fuzzing of parsers |

## What a protocol is

- Protocols can be social as well as technical. The restaurant wine ritual gives the host price privacy, integrity (right bottle, intact seal), and non-repudiation (you tasted it, so you cannot complain later). Traditional protocols evolved over long periods to meet both social expectations and threats.
- Technical upgrades do not always improve security. Electronic car keys cut theft; keyless entry brought it back through relay attacks. Moving from magnetic stripe to chip cards raised European fraud for years, because cloned stripes still worked in US cash machines, and a protocol flaw let thieves use stolen chip cards without the PIN.
- Protection against every attack is usually too expensive, so a protocol encodes threat assumptions. Password login assumes the user types into the right machine, which was reasonable for wired office terminals and is not for websites.

## Static secrets and eavesdropping

- Early car and garage remotes broadcast a fixed serial number. "Grabbers" recorded and replayed it. Separate lock and unlock codes did not help (record the unlock code in the morning). Sixteen-bit codes could be brute-forced in under an hour, and in a busy car park a scanner finds some car in about a minute. Doubling to 32 bits only showed the vendors misunderstood the problem: there were still only one or two valid codes per car, and replay still worked.
- A serial number used as a password is known to many people (dealers, registries, anyone who sees the order, delivery note or invoice).
- A widely used garage-door chip offered over half a million codes in theory, but implementers treated its three-state inputs as binary and wired only some of them, and it has no retry lockout, leaving a few hundred guesses. It is still sold years after the problem was published.
- Static credentials are sometimes fine: a swimming-pool barcode pass works because staff know the regulars. For anything online or worth stealing they are hazardous; IoT botnets grew on cameras with unchangeable passwords.

## Simple authentication: freshness and key diversification

- Use standard notation to make messages explicit. A token T sending its name and an encrypted block containing its name and a nonce to garage G is written `T → G : T, {T, N}KT`. To the left of the colon T is the principal; to the right it is the token's name. The arrow records what the designer intended, not what an attacker will do with the message.
- Encryption binds the fields together as well as hiding them. The verifier looks up the key for T, decrypts, checks the nonce is new, and checks the plaintext names T.
- A **nonce** ("number used once") proves freshness. It can be a random number, a counter, a challenge from a third party, or a timestamp; each resists different replays and costs differently. Cheap one-way devices without clocks use random numbers or counters.
- **Key diversification (derivation):** derive each device key from its identity under a master key, so extracting one device's key lets an attacker clone only that device. Protect the master key in the back end (a hardware security module).
- Short identifiers or counters undermine strong crypto: a 128-bit key derived from a 16-bit device number still has only 2^16 possible values, and collisions mean one remote opens another car.
- Protocol bugs give more, and simpler, attacks than weak ciphers. A prepayment electricity meter checked only that a token differed from the previous one, so alternating two cheap tokens recharged it forever.
- **Random nonces versus counters:** random nonces require the lock to remember many past codes; otherwise valet or rental-car attacks replay codes recorded during temporary access. Counters need resynchronisation after the key is pressed many times away from the lock. One product accepted a jump of up to 16, or a larger jump on a second press, with a 16-bit wrapping counter; a thief holding six well-chosen codes could then break it completely. Decide which failure you can live with.
- Expect adversaries to upgrade over the product's life. Printer and console makers used weak cryptography for accessory control, assuming the law would deter cloners; once courts allowed competitors to hire cryptanalysts, an arms race followed. Note that many security mechanisms serve business models (lock-in, phone locking that sends hundreds of millions of handsets to landfill) against the owner's interests.

## Challenge-response

- The verifier sends a random challenge; the prover returns it encrypted or MACed with a shared key: `E → T : N` then `T → E : T, {T, N}K`. Car immobilisers do this over short-range low-frequency radio, with the key's chip powered by the reader.
- Sound designs are routinely implemented badly the first few times. Between 2005 and 2015 every major immobiliser and remote-entry system was broken through protocol errors, poor key management, weak proprietary ciphers and export-controlled short keys:
  - A 40-bit transponder cipher was brute-forced from two responses; its successor fell years later to side channels and key management mistakes (keys with 24 bits of entropy, or derived from a readable serial number). A vendor that could update over the air fixed it; the others could not.
  - A garage and car cipher yielded its key after an hour's access to a token; some makers derived keys by XORing the device ID with a master key, so renting one car revealed the key for every car of that model.
  - A 48-bit cipher degraded under analysis from days to about a minute on a laptop after a handful of attempts.
  - A cipher with a 96-bit key had an effective strength around 49 bits, and a protocol flaw let attackers rewrite and search the key 16 bits at a time. The maker sued to suppress the research, then settled. Many cars shared a single global master key across millions of vehicles.
- A quick test: if a local garage can cut you a cheap spare electronic key, locksmith tools have broken the scheme. Secure key replacement is slow and bureaucratic, which is the recovery problem passwords have too.
- Universal master keys are sometimes unavoidable (a cardiologist must reprogram any pacemaker without network access; satellite TV cards), but they invite break-once-run-anywhere attacks. Putting them in cars without tamper-resistant chips was an egregious error.
- **Passive keyless entry** ran challenge-response at longer range with no button press, so thieves relay the radio exchange between the car and a key inside the house. UK car thefts rose 56% in 2017 and further in 2018 (about half the high-value thefts also used theft kits on the diagnostic port; in-vehicle bus authentication is weak too). Stopgaps: motion sensors in fobs, steering locks, keys kept in metal tins. Cryptography alone cannot fix relaying; the real fix is distance bounding through precise radio ranging (ultra-wideband ranging to about 10 cm), and an open low-rate variant was the recommended starting point.
- HTTP Digest authentication hashes a server nonce with the password and URI, avoiding password sniffing, but it is still open to middleperson attacks.

## Two-factor authentication

- Password generators: the server sends a challenge; the user keys challenge and PIN into a device that encrypts them under a key shared with the server and shows part of the result; the user types that back. Variants without a keypad encrypt a counter or the time. One large organisation's smartcard-based login cut network intrusions by nearly half in a year.
- Banks adopted calculators, some using the customer's bank card, and use part of the payee account number as the challenge when adding a payee.
- Limits that came true: a robber can use the device to confirm you gave the right PIN; phishers relay one-time codes in real time.
- Current note: standard one-time password algorithms (HOTP and TOTP) are what authenticator apps implement; they remain relayable. FIDO2/WebAuthn passkeys bind the response to the site's origin, which defeats real-time relay phishing.

## Middleperson (man-in-the-middle) and relay attacks

- **MIG-in-the-middle:** as told, enemy aircraft waited until friendly bombers raided, then flew through the defences, relaying the defenders' identify-friend-or-foe challenges to their own ground stations, which challenged the returning bombers and relayed the answers back. The details are disputed, but such tricks were used in several wars. The lesson stands: challenge-response proves someone with the key answered, not that the answerer is the one in front of you.
- The same attack works against keyless cars, against one-time password calculators (the phishing site opens a session with the bank and relays the bank's challenge to the victim), and even at postal chess (play two grandmasters and relay the moves).
- Defending takes layers: a recognised device, a password, a second factor, transaction risk scoring, and for high-risk actions a code computed over the transaction data itself (for example the payee account). Usability limits this; banks authenticate only part of the payee number because long entry drives errors and abandonment. Attackers also target fallbacks, such as tricking customers into calling a number that relays them to the real call centre.
- Bind authentication to the channel, the endpoint and the transaction content; authenticating only the person is not enough.

## Reflection attacks

- When two parties authenticate each other with the same key, an attacker can bounce a challenge back to another honest party (the wingman) and return the answer as its own.
- Include the responder's identity (and the intended recipient) in the authenticated response, and recognise your own messages so your own challenge is not reflected straight back.
- Reason carefully about what a response really proves. A correct reply within 20 milliseconds proves only that someone holding the key is within about 2,000 miles; that it is the named aircraft follows only if the response was not made by your own equipment and every copy of the key sits in correctly working hardware. Explicit analysis of trust assumptions is the core of protocol design.
- Protocols can create new risks: identify-friend-or-foe transponders were louder than radar returns, so the enemy tracked bombers at twice radar range by interrogating them. Later systems authenticate the challenge too, and use directionality and time of flight to hinder relays, though recorded challenges can still be replayed. A protocol that guards against one threat while increasing exposure to a likelier one may do net harm.
- Other hard issues in such systems: neutral parties, error rates in dense environments, equipment failure, key management, and coalitions of different nations.

## Manipulating the message

- Attackers alter content, not just identity. The two-token meter replay is one case. Taxi drivers insert pulse generators between the gearbox sensor and the meter to inflate distance; truck drivers drop pulses to hide speed and hours.
- Pay-TV "key log" attacks (delayed data transfer): when every decoder receives the same keys from its smartcard, one subscriber logs them and publishes them, and others decrypt recordings. Operators tolerated it as a hobbyist nuisance and disabled troublesome cards (from the 2nd edition). Lesson: if outputs are identical for all customers, one customer can share them with everyone.
- Control systems need anti-replay: communications satellites refuse a command seen before, or an attacker could replay a manoeuvre until the fuel ran out.
- Make each command unique and authenticated, and reject duplicates.

## Changing the environment

- A common and pernicious failure: the world changes until the design assumptions no longer hold.
- **Card data and PINs:** 1980s card standards assumed the magnetic stripe held nothing secret (the "name") and the PIN was the secret (the "password"), and that card readers sat in trusted bank machines. So only the PIN was encrypted. Then stripes gained security codes against forgery, and debit cards spread to shop terminals. A filling-station employee tapped the reader line and watched customers enter PINs, causing an epidemic of phantom withdrawals. Twenty years later, after the move to chip and PIN, gangs tapped hundreds of filling-station terminals, filmed PINs, and cashed clones in countries still using stripe-only ATMs. The changes were gradual, so nobody saw them coming.
- **Insiders appear:** a city transit ticketing system was finally hardened against passenger fraud just as privatisation split it among dozens of operators, who then gamed revenue-sharing formulas by routing sales through the most favourable outlet. A ski valley split pass revenue by turnstile counts, and a lift attendant swiped a spare card between guests (from the 1st and 2nd editions). When the parties sharing a system become competitors, treat them as potential attackers.
- Revisit protocol assumptions whenever deployment context, business structure, or the value at stake changes.

## Chosen-protocol attacks and key reuse

- Given a target protocol, an attacker designs a second protocol that breaks the first if users can be induced to use the same key or token in both.
- **Mafia-in-the-middle:** a dubious site asks visitors to "prove their age" by signing a challenge with the same device that authorises payments; the site relays a payment authorisation for resellable goods it is buying, the visitor signs it, and the site vanishes with the goods. International signature and authentication standards once allowed exactly this back-to-back reuse.
- Many protocols that are secure alone break when keys are shared across applications. Keep banking apps and other apps separated on the same phone; make a payment device show what is being signed and require users to enter transaction details themselves (from the 2nd edition).
- Multifunction cards add odd dependencies: a combined bank and military ID card swallowed by an ATM could keep an officer from his ship.
- Letting others build their security on yours creates hidden dependencies and liability: a bank card also used to load electricity meters means a card change can black out customers, and a bank compromise can too (from the 2nd edition). SMS two-factor authentication inherits the phone company's weakness to SIM swap.
- Use separate keys per purpose and per application, and do not let other services bootstrap their authentication from yours without a deliberate decision.

## Managing encryption keys

### Trust on first use (the resurrecting duckling)

- Local physical pairing can manage keys: a device trusts the first key it receives after a reset. Digital tachographs trust the first key sent over the sensor cable after factory reset; power-line networking adapters trust the first key in their default mode, and you press reset if one pairs with a neighbour's (an optional secure mode needs a printed key, which few use).
- A duckling imprints on the first moving thing it sees; if it imprints wrongly you need a way to return it to a newborn state. Provide a reliable reset, protect the first-contact window, and make the imprinting moment physical or local where possible.

### Key distribution with a trusted third party

- Alice asks a trusted server (Sam) for a key to talk to Bob; Sam returns the session key encrypted once for Alice and once for Bob; Alice forwards Bob's copy. Add timestamps so both can check freshness, and make credentials expire, or revoked users keep access.
- **Needham-Schroeder (1978)** uses nonces instead. Bob cannot tell whether the session key he is handed is fresh: Alice could replay an old ticket a year later. If Alice's key is ever compromised, the attacker can set up sessions with anyone, and revocation requires Sam to log every key ever issued. Whether this is a flaw or a shift in assumptions is debated: the original design assumed all principals behaved and attacks came only from outside. Today, assume the enemy may be a legitimate user.

### Kerberos

- The main practical descendant, used for Windows and Linux network login. It splits the trusted party into an authentication server (where users log in with a password and receive a session key) and ticket-granting servers (which issue tickets for specific resources), so different administrators can manage users and resources separately.
- Tickets carry a timestamp and lifetime, fixing the Needham-Schroeder revocation problem, but now clocks must be synchronised and an attacker may deliberately desynchronise them.
- A trusted third party can be compelled to hand over keys; protocols that avoid trusting one use public-key cryptography.

### OAuth and OpenID Connect

- OAuth delegates access: a site redirects you to your identity provider, which asks for consent and issues the site an access token for a specific resource. It is a complex framework built around cookies, redirects and stateless servers, with short- and long-lived tokens so access can be revoked.
- OAuth was not designed for user authentication, and tokens are not strongly bound to clients; it enables cross-site and consent phishing. OpenID Connect profiles OAuth for login and is what "sign in with" buttons use. Use OpenID Connect for authentication rather than inventing login on bare OAuth.
- Current note: current OAuth security guidance requires PKCE for authorization code flows and drops the implicit flow; follow the OAuth security best current practice rather than older tutorials.

### Practical key management

- Real systems hold huge amounts of key material: a bank has master, encryption and authentication keys for each of hundreds of ATMs, keys of the day for each interbank network, credentials for millions of customers, and Kerberos keys for thousands of staff (from the 2nd edition).
- Plan key management up front, not as an afterthought: how many keys, how generated, how long in service, how destroyed, and the longer list of concerns in key management standards.
- Provide headroom for next year's functions (separate spare keys) so you never reuse an existing key in a protocol that turns out to clash.
- Plan recovery from compromise; there is no standard way, so design one.
- Public-key cryptography eases distribution (public parts need integrity, not secrecy). Banks keep keys in hardware security modules that store application keys encrypted under internal keys, but the module's command interface (API) is itself a protocol and has been attacked many times. Both approaches add complexity and new failure modes.

## Design assurance

- Formal methods force every assumption into the open and either prove a property or exhibit an attack. Approaches include the BAN logic of belief, the random-oracle model used in cryptographic proofs (from the 2nd edition), process algebras such as CSP, and theorem provers such as Isabelle.
- **BAN logic (from the 2nd edition):** reason about what each principal is entitled to believe. Its core rules: if you see a message encrypted under a key you share with B, you believe B once said it (message meaning); if what B said is fresh, B still believes it (nonce verification); if B has authority over a statement and believes it, you may believe it (jurisdiction). Work backwards from the belief you need (for example, "the retailer trusts this electronic cheque") to the assumptions it requires.
- **A verified electronic purse (from the 2nd edition):** a stored-value card protocol was designed and verified this way, repeating all earlier fields in each message to stop cut-and-paste. A flaw still slipped in where nobody had verified anything: the key was a diversified per-card key wrapped in an undiversified bank key, so anyone who broke one card could strip the outer layer and sometimes replay messages. It was fixed before criminals found it. Vulnerabilities cluster at the boundaries between protection technologies (tamper resistance, protocol, back-end shadow accounts and hot-card lists), each owned by different experts who misunderstand the others' assumptions. Keep the fallbacks: shadow balances and blocklists catch forged cards when the hardware fails.
- Bugs keep turning up in verified protocols, outside the part that was verified. TLS was machine-verified in 1998, and about one bug a year followed, in later extensions and implementation details such as timing, not in the verified core. A proof tells attackers where not to bother looking.
- **Robustness principles:** make interpretation depend only on a message's content, not its context, so state everything important explicitly, especially principal names; make every message parse one way only, with unambiguous typed fields for names, addresses and timestamps; make it impossible to attack the parsing software through the protocol (no buffer overflows); be careful about how counters, timestamps and random challenges provide freshness and how encryption is applied. Public-key and signature protocols add further subtleties.
- Randomness in a protocol tends to help at other layers too, making cryptanalysis, side-channel and physical probing attacks harder.
- There is a tension between robust, fully specified and checked protocols and the engineering principle of not overconstraining implementers.
- Current note: tools such as Tamarin and ProVerif now analyse real protocols (TLS 1.3 was designed with formal analysis in the loop); prefer TLS 1.3 and published, analysed protocols over custom handshakes.

## Related

- `../../Fundamentals/WhatIsSecurityEngineering/whatIsSecurityEngineering.md` — authenticity as integrity plus freshness, principals and trust.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — passwords, phishing and the human side of authentication protocols.
- `../../Fundamentals/Cryptography/cryptography.md` — the primitives these protocols use, public-key protocols such as TLS and SSH, and the birthday bound.
- `../../Fundamentals/AccessControl/accessControl.md` — separating applications so keys are not reused across them.
- `../../Fundamentals/DistributedSystems/distributedSystems.md` — freshness, naming, clocks and revocation in distributed settings.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — card, ATM and payment protocols and their failures.
- `../../InDepth/MonitoringAndMetering/monitoringAndMetering.md` — prepayment meters, taximeters and tachographs.
- `../../InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — hardware security module API attacks.
- `../../InDepth/ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — identify-friend-or-foe systems in depth.
- `../../InDepth/CopyrightAndDRM/copyrightAndDRM.md` — accessory control and pay-TV protocols.
