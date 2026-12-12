---
name: security-advanced-cryptographic-engineering
description: "Cryptographic components used as trusted platforms: full-disk encryption, the Signal protocol and private contact discovery, Tor and anonymity, hardware security modules and API attacks, enclaves such as SGX and TrustZone, blockchains, wallets, smart contracts, exchanges, and failed crypto dreams such as blockchain voting, based on Chapter 20 (Advanced Cryptographic Engineering) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when designing or reviewing an API between a trusted and a less trusted component, a key-management or HSM integration, disk or storage encryption, end-to-end messaging, anonymity features, enclave or confidential-computing code, or a blockchain or smart-contract proposal, or when the user mentions HSM, PKCS#11, KMS, key vault, SGX, TEE, attestation, Signal, double ratchet, Tor, onion service, Bitcoin, Ethereum, Solidity, wallet, or 'put it on the blockchain'."
---

# Advanced Cryptographic Engineering

Cryptography is often used to build a component that the rest of a design trusts: an encrypted disk, a messaging protocol, an anonymity network, a hardware security module, an enclave, a shared ledger. Treat every such component as ordinary engineering, not magic. Each one grows complex under the hood, has bugs that need patching, costs money and performance, and gets entangled with compliance, liability and regulation. The recurring failure is not broken mathematics but the layers around it: the interface between the trusted part and the less trusted part, careless software engineering, missing systems thinking, and neglect of users. When a design leans on one of these platforms, ask what it actually protects against, what it costs, who maintains it, and what the less trusted side can make it do.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Assume the less trusted side will lie and probe with long call sequences**, and analyse the trusted component's interface for any chain of calls that leaks a secret.
- **Expose the smallest set of operations and no security-relevant parameters**, disabling or filtering every transaction your application does not need.
- **Bind every key to its type, purpose, and all of its parts**, write the key-type system down, and analyse it formally.
- **Treat every output as a leak**, keeping errors, check values, and timing independent of secrets and never encrypting secrets beside caller-chosen data.
- **Treat crypto components as ordinary software**: fuzz, patch, and maintain them, and give someone real expertise in them.
- **Pick the mechanism that addresses the actual threat**, such as hardware rate limiting for disk keys and access control for cloud storage, not encryption that only satisfies auditors.
- **Make key binding visible in end-to-end messaging**, with key-change notices, out-of-band verification, and a published limit on what the server keeps.
- **Default to a signed append-only log over a blockchain**, and if you use a chain or contract, plan upgrades and emergency control and treat transaction ordering as hostile.

### Red flags

- A security API that keeps gaining transactions or caller-tunable parameters for customer convenience.
- Key types that are not bound to their purpose, or key parts (halves, components, shares) that are stored or combined without binding.
- Exclusive-or used to combine keys, key components or PINs.
- Error messages or status codes that differ depending on secret data.
- Encryption of secret material concatenated with caller-controlled data of caller-chosen length.
- Key check values, fingerprints or hashes of secrets exposed to callers without considering precomputation.
- Downgrade or backward-compatibility modes reachable by the caller.
- A disk key derived from a password with no hardware rate limiting; a factory reset that does not destroy keys.
- "Data is encrypted at rest" offered as the answer to a threat that is really about access control.
- End-to-end encryption whose key server can add or swap keys silently, or that hashes phone numbers for "private" contact discovery.
- Anonymity features that send plaintext over the anonymity network, or ignore browser and application identifiers.
- Enclave code with secret-dependent branches or memory access, or that can be called as an oracle by the untrusted host.
- Trust in a remote attestation without knowing how keys are provisioned, grouped and revoked.
- Brain wallets, hot wallets holding large balances, or custodial balances not reconciled against the chain.
- Smart contracts deployed with no upgrade or emergency plan, or logic that assumes transaction ordering is fair.
- "Put it on the blockchain" where a signed append-only log would do.
- Argument checks in a wrapper or filter that the checked component re-reads later (TOCTOU).

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Which operations the trusted component (HSM, KMS, enclave, privileged service) exposes | A minimal call set; every other transaction disabled or filtered; no caller-tunable security parameters | Review enumerates call sequences, not single calls; tests that disabled calls are refused |
| Key typing and binding | Keys tagged with type and usage, bound to all their parts; no XOR combination of secrets | Formal or tabular model of key types; tests that a key cannot be used outside its type |
| Error and status behaviour of secret-handling calls | Uniform errors independent of secret values; constant-time comparisons | Tests that malformed inputs with different secrets give identical responses and timing |
| Storage encryption | Platform FDE with hardware-backed rate limiting; key destruction on reset | Tests of reset and wipe paths; review that encryption at rest is not the only control on cloud storage |
| Messaging key verification and change policy | Visible key-change events, out-of-band verification, fail-closed on key change with pending messages | Tests that a server-side key substitution is visible to the user |
| Contact discovery and metadata retention | Private discovery (not hashed identifiers); a written retention policy enforced in code | Review of server-side data kept; test that enumeration of identifiers is rate-limited |
| Use of enclaves or confidential computing | Oblivious, branch-free handling of secrets; batched calls; attestation checks with version pinning | Side-channel review; tests that the enclave rejects rollback and unexpected call sequences |
| Whether a blockchain is needed | Default to a signed append-only log; if a chain is used, define upgrade, admin-key and ordering assumptions | Review of the threat model behind the choice; tests for reentrancy, front-running and ordering assumptions |
| Secrets in application code | Secrets in a managed vault or HSM, fetched at runtime | Scan for inline credentials in code and configuration |

## Sources of the "trusted crypto component" idea

- Three traditions produced these designs: government systems that minimise the trusted computing base (data diodes, multilevel encryptors); banking, with smartcards as tokens and HSMs guarding PINs and keys; and academic cryptography of the 1980s and 1990s that hoped to solve social problems (anonymous communication, untraceable cash, rig-proof elections) with mathematics.
- In every case reality was messier than planned. Expect interaction with policy and liability, not only attack-surface reduction.
- Most of these platforms (all except HSMs) are also used by criminals. Consider abuse as a design input.

## Full-disk encryption

- Purpose: if the device is lost or stolen, the thief gets hardware, not data. The key depends on an initial authentication step and is forgotten when the machine sleeps or powers off.
- Regulators in many places treat loss of an encrypted device as not requiring breach notification. That makes FDE a compliance tool as much as a security one.
- Deriving the disk key directly from a user password lets a thief guess offline at full speed. Use a hardware component (a TPM or secure element) that rate-limits guesses, and bind the key to trusted boot.
- Integration belongs in the platform: trusted boot of an authentic OS, recovery keys, software upgrades, swap space, repairs, backup and restore, and factory reset all interact with the key. Prefer the vendor's integrated FDE over bolt-on products.
- Use a mode designed for storage: XTS-AES tweaks each block with its sector number and handles disk block sizes. With AES instructions in the CPU, overhead is a few percent.
- Known failures and lessons:
  - Cold boot attacks: cooled DRAM keeps the transient key long enough to reboot into a small OS and image memory. Keys in RAM of a running or suspended machine are exposed to a physical attacker.
  - Badly engineered factory reset on many Android phones left credentials, including FDE keys, recoverable from second-hand devices. Test that "wipe" really destroys keys.
  - Self-encrypting drives from leading vendors were found insecure, and the OS's own encryption silently deferred to them. Do not let a software layer turn itself off because hardware claims to do the job.
  - Encrypting cloud storage buckets (for example S3) satisfies auditors, but their real failure mode is misconfigured access control, which encryption at rest does not address. Do not mistake tick-box encryption for protection against the threat you actually face.
- Abuse: freely available disk-encryption code, combined with cryptocurrency for payment, made ransomware practical. And users treat FDE as insurance and fail to report a lost laptop even when the password may be exposed. Keep incident reporting independent of whether FDE was on.
- TrueCrypt offered a hidden volume whose existence is deniable; crypto phones sold to criminals used the same idea with hidden partitions.

## Signal and end-to-end messaging

- Phones are lost, stolen and sent for repair, so long-lived keys in a messaging app are often exposed. Design for forward secrecy (a compromise today does not reveal past traffic) and post-compromise security (the protocol heals after a compromise so future traffic is protected again).
- Key setup for parties who are not online at the same time (X3DH): each user publishes a long-term identity key and a signed prekey (optionally one-time prekeys) to a server; the sender fetches them, makes an ephemeral key, combines several Diffie-Hellman results, and hashes them into a shared secret.
- The double ratchet then derives a fresh key per message, mixing a hash-based KDF chain with new Diffie-Hellman exchanges carried in messages, with care for out-of-order delivery. The goal is that an attacker must keep a device compromised continuously to keep reading traffic.
- The weak point is the initial binding of identity to key. Whoever controls the key server can substitute a key or add a "ghost user" to a conversation; some agencies have proposed compelling providers to add a silent law-enforcement key to a user's device keyring. Mitigate with open-source clients, visible key-change notices, and out-of-band key verification.
- Impersonation in practice means taking over the victim's phone or number: device theft or hacking, SS7 interception of SMS, or SIM swap. A registration-lock PIN helps against SIM swap. Against a nation state with SS7 access, the only defence is operational: an unlinked phone and number, never co-located with known devices.
- Metadata (who talks to whom, when) is where most intelligence value lies. Encryption of content does not hide it. For a whistleblower, protection depends on the size of the anonymity set; being one of a few people with the app installed can identify you.
- Contact discovery: uploading the address book reveals the social graph to the provider and to anyone who can subpoena it. Hashing phone numbers does not help, because the phone-number space is small enough to enumerate (researchers scanned every US number and found millions of users). Signal moved to private contact discovery inside an SGX enclave.
- Joining a service can itself leak: contacts already on the service are told you joined.
- The message server stores undelivered messages and group memberships. Decide and publish what the server keeps and for how long. When keys change with messages pending, fail closed rather than silently re-encrypting to the new key.
- A forced PIN rollout for encrypted contact backup triggered user backlash: users assumed message content was being stored, distrusted short PINs, or rejected any central data. Explain changes to security-relevant data handling before shipping them.
- Governance matters: a widely relied-on security tool controlled by a few people is critical infrastructure; consider who can change it and how users would know.

## Tor and anonymity

- Onion routing separates routing from identity: the client builds a circuit through three volunteer relays, each knowing only its neighbours, so linking the user to the destination needs compromise or monitoring at both ends.
- It descends from Chaum's mixes. Practical anonymity needs more than one mix, engineering for the specific traffic type, and above all scale: you can only hide in a crowd, which is why the US Navy opened the system to the public.
- The Tor Browser exists because the network is not enough: cookies, JavaScript and browser fingerprinting deanonymise users, so the client must control them too.
- Known limitations, documented from the start:
  - A malicious exit relay sees and can tamper with unencrypted traffic; embassy webmail passwords were harvested this way. Always run TLS end to end over anonymity networks.
  - Applications leak identity through logins, content and query patterns (a few local and hobby searches can identify a person).
  - Low-latency systems are exposed to traffic analysis; an adversary controlling or watching both entry and exit can confirm a circuit by timing and volume. One agency was caught running relays that marked headers to make this easier.
  - The relay list is public, so censors block it; unlisted bridges and traffic obfuscation respond, and censors keep probing.
- Onion services (sites reachable only through Tor, addressed by a key) have been taken down through operator opsec failures, server hacks, supply-chain tracing, cryptocurrency tracing, and browser zero-days. Anonymity needs operational security as well as software.
- Costs: page loads take about a second instead of hundreds of milliseconds; compliance entanglement cuts both ways, as it evades both censorship and law.
- Security infrastructure run by volunteers needs leaders who can bridge engineers, activists and relay operators with different motives.

## Hardware security modules and API attacks

- HSMs enforce separation of duty in banking (no single insider sees a card's PIN and details), hold TLS private keys away from developer laptops and cloud memory dumps, and protect signing keys for high-value assets.
- Tamper resistance is necessary but not sufficient. When a computation is split between a trusted and a less trusted component, assume the less trusted side will lie, cheat, and probe with unexpected command sequences. The question to ask: is there any chain of calls, perhaps a long one, that leaks a secret?
- The XOR-to-null-key attack: a transaction that combines two key components by exclusive-or could be given the same component twice, producing a known all-zero key of a privileged type; another transaction then exported the most valuable key under it. Lesson: never let a combination operation accept inputs that cancel out, and bind each key to its type and purpose.
- A formal model of key types immediately found another flaw: an account number could be submitted as if it were a MAC key and encrypted under the PIN key, yielding the PIN. Lesson: write down the type system and analyse it formally; documentation that only says "keys encrypted under master keys 14 and 15" hides the policy.
- Backward compatibility: two-key triple-DES degrades to single DES when both halves are equal. The IBM 4758, certified at the highest FIPS 140-1 level, stored the halves separately without binding them, so halves of different single-DES keys could be spliced into a known double-length key and used to export others. Lesson: bind together all parts of a key, and treat downgrade paths as attack paths.
- Time-memory trade-off: key check values (the encryption of zeros under each key) let an attacker precompute a large table, then ask the device to generate keys until one matches. Lesson: check values and similar fingerprints of keys are attack material.
- Error-message oracle: with a PIN block format that XORs the PIN with the account number, sending a wrong account number made the device return a format error whenever the result was not decimal; a few dozen requests reveal the PIN. Lesson: errors are outputs, and outputs leak.
- Decimalisation-table attack (differential protocol analysis): the table that maps hex to decimal digits during PIN derivation was a caller-supplied parameter. Varying it one entry at a time and watching whether the encrypted result changes reveals the PIN in a few dozen calls. Vendor rules restricting tables did not help. The real fix was to remove the parameter. Lesson: comparing many slightly varied runs of the same protocol leaks secrets; do not expose security-relevant parameters to the caller.
- This is secure multiparty computation in miniature: one party's secret combined with inputs a hostile party controls. Even simple cases are hard enough that you end up nailing parameters down until they might as well not be configurable.
- EMV secure-messaging attack: a transaction mandated by the card industry encrypted a variable-length caller message followed by a key. Choosing the length so that one key byte falls in a block with known bytes, then cycling the guessed byte, extracts the key byte by byte. Lesson: never encrypt secret material concatenated with attacker-controlled data of attacker-chosen length.
- Cloud and CA HSMs: researchers fuzzed the vendor's emulator for a PKCS#11 HSM, found memory-safety bugs, bypassed authentication and read out keys. Sophisticated crypto was undone by ordinary software bugs. Fuzz and patch HSM firmware like any other software.
- Root cause across all of these: featuritis. Customers keep asking for new transactions, and each one can interact with the others. At some point every HSM on the market had a published attack.
- Managing HSM risk:
  - Configuration management and prompt patching apply to HSMs as to any server. Make sure someone actually has HSM expertise; banks often do not.
  - Enable only the transactions your application needs; filter the rest out at a gateway if you cannot buy a cut-down device (from the 2nd edition). Read the attack literature before deciding which are essential.
  - Moving to a cloud HSM or an enclave-based key vault does not remove application-level API flaws; they move with the application.
  - Atomicity matters, and XOR is a poor way to combine keys or PINs (from the 2nd edition).

## API attacks beyond HSMs (from the 2nd edition)

- The general failure: calls that are safe in isolation become unsafe in combination, through application syntax, feature interaction, slow information leakage, or concurrency. Leakage that is harmless per call becomes fatal when an attacker can drive hundreds of calls per second.
- Example in embedded systems: prepayment meter token vending let an operator set the lowest tariff and issue underpriced tokens because tariff was not bound into the end-to-end protocol.
- System-call wrappers (reference monitors, sandbox filters, antivirus hooks) check arguments, then the kernel uses them later. Because calls are not atomic and kernels are highly concurrent, an attacker can change memory between check and use (TOCTOU), for example by forcing a page fault in the middle of a path argument. Race windows are large and reliable.
- Lesson: an interposed filter in front of a vulnerable API is fragile under concurrency; it would need to understand memory layout as well as the kernel. Fix the API instead: copy arguments once into protected memory before checking, or use message passing.
- Lesson for any trusted/untrusted split (enclave app halves, privileged helpers, browser APIs exposed to web pages): the interface language is the security boundary. Keep it small, explicit, and analysable.

## Enclaves

- Enclaves aim to run computation securely on a machine operated by someone you do not fully trust. Predecessors: DRM obfuscation and the "trusted computing" initiative with a TPM.
- Arm TrustZone: inside the phone's system-on-chip, but its trust boundary is effectively the whole board (enclave data can appear on the bus and in DRAM). Mainly used to protect the baseband and enforce carrier locks, where hardware attack is not the concern. Banking-app developers avoided it because, until 2015, code had to be signed by each OEM and differed per chip, and vendor claims about closed platforms are hard to assess.
- Intel SGX: perimeter is the CPU package; memory is encrypted and integrity-protected outside the chip; enclaves run in user mode isolated from the OS and hypervisor. Target use: cloud tenants protecting data from other tenants, rogue administrators, hypervisor bugs, and legal compulsion of the provider.
- Software attestation lets the CPU prove to a remote party that specific code is running unmodified on genuine hardware. Chips derive persistent keys from fused secrets and receive a group attestation key (EPID) from Intel; enclave authors sign their enclaves; secret migration is allowed only to equal or higher versions, giving anti-rollback for enclaves and microcode.
- Class-break risk: extracting one chip's master derivation key breaks attestation for every chip in the same group; this happened to AMD's equivalent through a microcode bug. Attestation group sizes and decisions are opaque, so relying parties must trust the vendor.
- Most of SGX is microcode and therefore changeable. Transient-execution attacks (Spectre-class and successors) have repeatedly broken enclave confidentiality, and some side channels are declared out of scope by the vendor. If a capable opponent can run code on the same machine, assume they can learn your secrets.
- Writing enclave code: no data-dependent branches or memory access in critical sections, much like constant-time crypto code; it is manual, ad hoc and error-prone. Enclave memory was limited (128 MB for the first SGX generation), and context switches are expensive, so batch work.
- Signal's private contact discovery runs inside SGX: clients attest the enclave, then submit contacts; it required oblivious data structures to avoid leaking through access patterns, and batching to be fast enough.
- Microsoft's cloud key vault uses enclaves and HSMs to keep secrets such as keys, passwords and tokens out of application code. Prefer a managed secret store to inline credentials.
- The toolchain is restricted and security tools such as antivirus are excluded, so enclaves can host malware that hides from detection and attacks neighbouring enclaves.
- Even if you trust the hardware vendor and its attestation service, the application-level risk of HSMs remains: if your enclave code can be used as an oracle by less trusted code, it will be.
- Intel's Management Engine is another trusted microcontroller running a proprietary firmware TPM and a Java execution environment, useful for trusted paths (for example to a PIN pad) but with its own string of vulnerabilities and widely distrusted as a backdoor.
- Current note: confidential-computing designs have moved toward whole-VM isolation (AMD SEV-SNP, Intel TDX, Arm CCA), and Intel deprecated SGX on client processors. The lessons above (opaque attestation, side channels, oracle risk in your own code) still apply.

## Blockchains

- Bitcoin: an append-only public ledger of signed transactions; users appear as pseudonymous addresses (hashes of public keys); payments spend unspent transaction outputs; miners bundle transactions into blocks secured by proof of work; difficulty adjusts to about one block every ten minutes; miners earn a halving block reward plus fees; the longest chain wins, so finality is probabilistic (about six blocks, roughly an hour); disputes can cause forks; scripts make payments programmable.
- It achieves distributed consensus among mutually mistrustful, unidentified parties by combining cryptography with economic incentives, a different approach from Byzantine fault tolerance. Common pattern of failure: elegant cryptography let down by shoddy software, little systems thinking, and almost no concern for users.

### Wallets

- Ownership is knowledge of a private key; there are no accounts. Brain wallets (keys derived from a passphrase) are cracked by exhaustive search against public addresses and emptied quickly.
- Software wallets on disk are exposed to malware; hardware wallets are small HSMs and may be kept offline (cold). Physical coercion remains: people known to hold large amounts have been robbed at home.
- Hosted (custodial) wallets do not solve coercion and have enabled widespread fraud.

### Miners

- Mining moved to ASICs and concentrated into a few opaque pools, often where electricity deals are available. Energy use is comparable to a mid-sized country's emissions.
- 51% attacks: renting enough hash power lets an attacker rewrite recent history and double-spend. Real attacks on smaller chains stole millions for a fraction of the cost without collapsing the coin's price. Reason about game theory, not only cryptography; simple incentive arguments do not always match reality.

### Smart contracts

- Ethereum offers a Turing-complete VM (usually programmed in Solidity). Main real use is decentralised exchanges.
- When transactions carry extractable value, consensus stops being incentive-compatible: bots front-run trades and bid up fees in priority gas auctions, and exploit contract bugs for profit.
- The DAO contract bug drained a large investment fund; reversing it required a hard fork that split the chain. Immutability means you cannot patch; plan for upgrade and emergency control before deploying, and expect that this undermines the "trustless" claim (many exchanges keep admin keys).
- A public-sector study found smart contracts unsuitable for benefits decisions: law changes and bugs need updates, officials need control, rules sometimes need bending, and programmers write more bugs in unfamiliar languages.
- Current note: front-running and reordering by block producers is now studied as maximal extractable value (MEV); treat transaction ordering as attacker-controlled when designing on-chain logic.

### Off-chain payments

- Layer-2 payment channels lock funds on-chain and then exchange signed updates off-chain, using hashed time-lock contracts (pay if a hash preimage is revealed before a deadline). Real systems need dispute resolution and routing, and tend to centralise into hubs.
- Costs: forwarding nodes need liquidity; participants must stay online (hot-wallet theft risk, front-running when a preimage is broadcast, mass failure after network outages); attackers can tie up liquidity with payments they later cancel at no cost.

### Exchanges, crime and regulation

- Most cryptocurrency victims lost money to exchanges that collapsed, were hacked, or claimed to be hacked; early on nearly half of exchanges failed. Mt Gox had chaotic controls and, as a custodial exchange, showed customers balances that did not exist on the blockchain.
- Custodial exchanges are effectively unregulated banks: transfers between their customers may never touch the chain. Market manipulation, large Ponzi schemes, ransomware, bulletproof hosting and laundering through mixers and over-the-counter brokers all rely on cryptocurrency.
- Pseudonymity is weak: the ledger is permanent and analysable, and large criminal sites have been traced through payment flows. Mixing taints coins. Privacy coins (Zcash, Monero) resist analysis better; Monero is widely mined by malware.
- Regulation pushes back with anti-money-laundering and know-your-customer rules, licensing, and the travel rule for identifying parties to large transfers. Exchanges largely ignored SIM-swap risk to customer accounts while banks addressed it; protect exchange logins at least as well as bank logins.
- Current note: the EU's Markets in Crypto-Assets Regulation (MiCA) now licenses crypto-asset service providers, and Ethereum moved from proof of work to proof of stake in 2022.

### Permissioned blockchains

- Enterprise ledgers (Hyperledger, Enterprise Ethereum) replace proof of work with Byzantine fault tolerance, sometimes using SGX in consensus.
- A major bank's exploration concluded that most applications need no blockchain at all: a forward-secure, append-only signed log suffices, and where a blockchain helps, a public one is unsuitable. Blockchain apps must still integrate with legacy systems without adding security or usability hazards. An official gazette published on a blockchain was hacked to carry fake news.

## Crypto dreams that failed

- Blockchain voting: a municipal trial broke the link between tally and chain through last-minute fixes, and the chain disappeared after the election; a mobile voting app was reverse-engineered and found to let attackers expose or alter votes regardless of the blockchain. Elections are stolen through registration, funding, media, intimidation and rule changes, none of which a ledger addresses.
- Anonymous communication, digital cash, threshold signatures and electronic auctions were all expected to fix social problems; deployments fell short.

## Lessons to carry into design

- Technical: crypto systems are software; they have bugs, need patching, and grow features until the features break them.
- Economic: every advanced mechanism has a real cost (HSM prices, enclave memory and context-switch overhead, mining energy, constrained smart contracts), and maintenance and technical debt grow over time. Do the cost-benefit sum explicitly.
- Policy: these mechanisms become entangled with liability, either to satisfy regulation (HSMs under card-scheme rules, enclaves to reassure cloud customers) or to evade it (cryptocurrencies). Expect externalities and power struggles.
- Decentralised protocols fossilise; end-to-end encryption needed a new platform that could impose it rather than retrofitting email. In Signal, Tor and Bitcoin the real consensus is social: the developers.
- Summing up forty years of applied crypto, Anderson's verdict is "there ain't no such thing as a free lunch".

## Related

- `../../Fundamentals/Cryptography/cryptography.md` — the primitives and modes these platforms build on.
- `../../Fundamentals/Protocols/protocols.md` — protocol robustness and explicitness, which API design inherits.
- `../../Fundamentals/AccessControl/accessControl.md` — TrustZone, SGX and reference monitors as access-control mechanisms.
- `../../Fundamentals/DistributedSystems/distributedSystems.md` — Byzantine fault tolerance compared with blockchain consensus.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — PIN management, HSM separation of duty, SIM swap.
- `../../InDepth/TamperResistance/tamperResistance.md` — the physical protection HSMs and wallets rely on.
- `../../InDepth/SideChannels/sideChannels.md` — cold boot, cache timing and transient-execution attacks on enclaves.
- `../../InDepth/InferenceControl/inferenceControl.md` — why anonymity and pseudonymity fail under inference.
- `../../InDepth/NewDirections/newDirections.md` — crypto phones, elections and other emerging topics.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — lawful access, ghost users and metadata collection.
