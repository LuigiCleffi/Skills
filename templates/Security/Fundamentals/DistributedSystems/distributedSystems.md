---
name: security-distributed-systems
description: "Security of distributed systems: concurrency (stale state, revocation, TOCTTOU, locking and callbacks, update order, deadlock, ACID versus convergence, secure time), fault tolerance and recovery (Byzantine failure, fail-stop and redundancy, resilience goals, levels of redundancy, backup versus fallback, denial of service and forced fallback), and naming (Needham's principles, Zooko's triangle, identity, cultural assumptions, uniqueness, stability, restricted names, types of name), based on Chapter 7 (Distributed Systems) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when designing revocation, caching of credentials, replication, backups, disaster recovery, or failover, choosing identifiers, keys, or user names, merging systems or customer records, relying on clocks or NTP, or defending against DDoS and downgrade to fallback modes, or when the user mentions eventual consistency, race conditions, idempotency, Byzantine faults, chaos engineering, ransomware recovery, identity, names, or IDs."
---

# Distributed Systems

Authentication, access control, and cryptography are not enough to make a large system secure: things must also happen in the right order, survive failures and attacks, and refer to the right principals and objects. Many breaches are concurrency failures (old data, inconsistent or misordered updates, assumed consistency that does not exist); much of the real security budget goes on availability and recovery; and many surprises come from names that are asked to do too much. Apply the decades of distributed-systems knowledge deliberately: decide how fresh security state must be and what that costs, design recovery and test it for real, and scope every name to a purpose.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Set a staleness bound for every security decision** that relies on cached or replicated state, and decide who carries the loss and how fast revocation reaches each relying party.
- **Notify relying parties when security state changes** (publish, register, notify) for credentials whose use creates obligations, instead of hoping they poll a revocation list in time.
- **Pick a consistency model per data set**: transactions where invariants must hold, or convergence through version numbers and append-only records, plus a tolerated, monitored correction account for residual discrepancies.
- **Decide how final each operation is** and give victims a reversal path, because some share of accounts is always under criminal control.
- **Prefer components that stop over ones that answer wrongly**, sign messages so a faulty peer cannot tell different stories, and make faulty parts quick to identify and exclude.
- **Treat backup, redundancy, and fallback as separate tools**: keep immutable, offline, long-retention backups, restore-test them for real, and make fallback modes rate-limited and no weaker than necessary.
- **Scope every identifier to one purpose**: opaque, never reused, never treated as a secret, and separate from display names, so one access can be revoked without breaking unrelated functions.
- **Model human names as free-form and changeable**, allowing several names per person, and never key records on names or email addresses or merge records without checking who sees the result.

### Red flags

- Authorisation decisions made from cached or replicated state with no defined staleness bound or revocation path.
- Check-then-act sequences across services or files without atomicity, versioning, or idempotency keys.
- Retries and duplicate detection keyed on something other than a per-operation unique identifier.
- Assuming the order in which events arrive equals the order in which they happened; using wall-clock timestamps from clients for security decisions.
- Hard-coded third-party NTP servers, unauthenticated time used for licences, token expiry, or certificate checks.
- Replicas, backups, or analytics copies with weaker access control than production; no plan for deleting data from all copies.
- Backups that are online and writable by the production identity, never restore-tested, or kept too briefly to outlast a dormant ransomware infection.
- Failover or fallback modes weaker than the primary (magnetic-stripe fallback, SMS fallback for strong MFA, HTTP fallback) that an attacker can trigger by denial of service.
- Redundant components whose disagreement nobody has decided how to resolve, or which can return wrong answers rather than stopping.
- A single central identity, CA, or login provider with no plan for its compromise.
- Public identifiers (email, phone, national ID, account numbers, sequential IDs) used as secrets or authenticators; SMS codes as the only second factor for high-value actions.
- Database schemas with mandatory first-name and surname fields, uniqueness on human names, or identity keyed to email addresses that will change.
- Merging customer records on name and address without considering who sees the merged result.
- "Put it on the blockchain" offered as the fix for ordering, identity, or record-keeping.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Staleness allowed per security decision; revocation latency | Cache TTLs, revocation lists or short-lived tokens, push notification of changes | Revoked credential rejected within the agreed window on every relying service |
| Consistency model per data set (ACID, serialisable, or convergent) | Transactions, version numbers, append-only logs, idempotency keys | Concurrency and duplicate-delivery tests; race tests on check-then-act paths |
| Finality and reversal of each operation | Reversal workflows, holds, and audit trails | Tests for reversal and for refusal after the finality point |
| Time sources and use of time | Authenticated time (NTS or internal servers), logical clocks or nonces in protocols | Clock skew and rollback tests; no security decision on client-supplied time |
| Failure model per component | Fail-stop checks, quorum or Byzantine-tolerant replication where needed | Fault injection: crash, wrong answer, partition |
| Backup, retention, and restore objectives | Immutable, offline, long-retention backups; journalled changes | Regular restore drills; backups unreadable to production credentials |
| Fallback modes and their limits | Rate limits, monitoring, and lower ceilings on fallback paths | Tests that DoS of the primary does not unlock unlimited weak fallback |
| DDoS posture | CDN or scrubbing front end; origin reachable only through it | Load and failover tests; origin not directly reachable |
| Identifier scheme per purpose | Opaque, purpose-specific, non-reused IDs; display names separate from keys | No identifiers used as secrets; ID reuse and merge scenarios tested |
| Personal name model | Free-form full name and optional fields; support for multiple and changed names | Tests with mononyms, non-Latin scripts, name changes |
| Dependency map | Inventory of external services (identity, time, DNS, cloud SLAs) | Review of single points of failure and provider SLA gaps |

## Concurrency as a security problem

- Concurrency control, like access control, stops users interfering with each other by accident or on purpose, and failures appear at every level from CPU pipelines (Spectre) through virtualisation to business logic.
- Systems are growing more concurrent because of scale (hyperscale fleets of millions of machines), device complexity (cars with dozens to hundreds of processors), virtualisation (a few real CPUs become thousands of virtual ones), and interaction complexity (a car rental calls card, credit, and insurance services, which call others).
- Amdahl's law limits parallel speedup: if three quarters of a job parallelises, the ceiling is four times, and eight cores give under three. Concurrency is hard to get right, and security depends on it.

## Old data versus the cost of propagating state

- Replay attacks (out-of-date credentials accepted) and races are both concurrency failures. **Time-of-check-to-time-of-use (TOCTTOU)**: the 1960s OS/360 read a file to check permissions and then read it again to use it, so a user could swap the file in between; the Unix `mkdir` race is the same pattern. Systematic tools find these in file systems, but they keep reappearing in virtualised system calls and in business logic.
- Fixing staleness is not always economic, because propagating changes in security state costs money. Payment cards show the trade-off: terminals cannot hold a complete hot-card list or call the issuer for everything, so there are tiers: offline approval below a **floor limit**, the acquiring bank's list above it, the card network's international list higher up, and the issuer for the largest. Only local or large transactions are checked against fresh state.
- Centralised intelligence can beat distributed lists: a fraud service tracking the few dozen ATMs most recently used for card-testing has subscribing banks decline all transactions there for about half an hour, which defeats thieves who try stolen cards one after another.
- Global revocation is expensive: one defence department issued 16 million certificates and soon had to push 10 million revocations to every security server daily, with some systems taking half an hour to load them at start-up.
- That cost drives centralisation (large platforms offering login as a service; CAs offering online credentials), which concentrates risk. The DigiNotar compromise in 2011 produced fake certificates used against Iranian Gmail users; the CA called in auditors instead of acting, browsers removed it, the firm collapsed, and Dutch government services were offline for days.
- Decide explicitly, per credential and per decision, how stale security state may be, who bears the loss in that window, and how fast revocation reaches each relying party.

## Locking and callbacks

- **Locking** (version control, file locks) prevents conflicting writes or flags contention. **Callback** has a server notify every client that relies on a piece of security state when it changes.
- Hotel card pre-authorisation separates authorisation from settlement and lets the bank call the merchant if the card is cancelled: a **publish-register-notify** model of robust distributed authorisation.
- Callbacks are not universal. Issuers may not want to run them, and holders may object to the issuer learning every use. Governments do not guarantee ID documents, and citizens would object to a log of every presentation; India's Aadhaar biometric checks create exactly such a trail, open to officials and anyone who bribes them.
- Distinguish credentials whose use creates an obligation on the issuer and changes important state (credit cards) from those that do not (passports). The first kind needs ordering and callbacks; the second is essentially stateless.

## Order of updates

- Order is irrelevant for some accounts and decisive for others (a credit and a debit hitting a nearly empty account). Ordering has no clean general solution; good distributed design arranges work to be either strictly sequential or fully parallel.
- Banks traditionally batched overnight, applying credits before debits, then reversed bounced payments; where cash had already left an ATM, customers effectively borrowed without authorisation. **Real-time gross settlement** books payments in arrival order, but is often an overlay on overnight batch systems, and outcomes then depend on human, system, and network timing. Card schemes are hybrid: credit limits in real time, settlement in batch.
- Blockchains do not dissolve the ordering problem; proof-of-work costs too much energy for most uses, and cryptocurrency systems rely on off-chain tentative updates reconciled later, much like cheque clearing. No general-purpose magic solution exists.
- Identity documents care only about issue and expiry dates, not the order of visa stamps.

## Deadlock

- Deadlock (the dining philosophers) gets much harder with distributed lock hierarchies where failures make locks unreliable.
- Bureaucratic Catch-22s are deadlocks too; manual processes find a fudge, but software removes that escape. Provide an explicit override or exception path, with accountability, when you automate a process.
- The **battle of the forms** (each side's order or acceptance cites its own terms) is a non-converging business protocol; online, the winner is whoever makes the other trade through its website. Firms design systems so failures land in their favour, and these liability games harm security and safety.

## ACID, convergence, and durability

- **ACID**: atomic (all or nothing, easing recovery), consistent (invariants hold, such as debits equalling credits), isolated (serialisable), durable (cannot be undone). Each property can fail or be attacked in obscure ways, and each may be more than needed.
- Often **convergence** is enough: if traffic stopped, all replicas would eventually agree. Achieve it with timestamps, version numbers, and append-only records.
- Plan for unrecoverable discrepancies. Audit managers fight entropy: gateways guess at fields that different national systems treat as optional, guesses go wrong, and some exploits are never understood. Institutions end up with a tolerated correction account (sometimes called "branch differences") and a target to keep it small (from the 2nd edition).
- **Durability conflicts with recoverability**: some small share of accounts is always under criminal control, so banks freeze and reverse fraudulent payments, and criminals route money through institutions and jurisdictions that reverse slowly or never. Decide how final each operation is and how victims get redress; one option is to charge a premium for irrevocable payments so the risk is priced (from the 2nd edition).
- In multilevel military systems, queries for data above the requester's clearance may be answered with a cover story, and searches must carry clearances so results can be filtered, creating hard conflicts with ACID and performance (from the 2nd edition).

## Secure time

- Clocks are attack surfaces: inducing clock error attacks protocols such as Kerberos; a **Cinderella attack** winds a clock forward so a time-locked licence (say on a firewall) expires; mass clock manipulation could deny service across many IoT or DRM-protected devices.
- Time is harder than it looks: leap seconds are unpredictable and must be broadcast; minutes can have 61 or 62 seconds; many places use other calendars; some ATMs skipped balance checks for days after Y2K.
- Options: radio or GPS clocks (GPS can be jammed by a passing truck); voting clock-synchronisation protocols, hardened by signing (from the 2nd edition); **Lamport (logical) time**, caring only whether A happened before B, which is what challenge-response does instead of timestamps; linked-hash timestamping services that publish a running hash proving a document existed by a date (from the 2nd edition); certificates bounded by serial-number ranges plus revocation instead of dates, as one large provider does internally.
- **NTP** offers clock voting and server authentication and suffices for many uses, with care: router makers who hard-coded a university's NTP server flooded it (one paid $375,000 for three years of service, and a second vendor repeated the mistake), and since 2016 open NTP servers have been used to amplify DDoS attacks, so many networks block them. Choose and configure time sources deliberately for fleets of devices and follow current guidance.
- Current note: Network Time Security (NTS, RFC 8915) adds cryptographic authentication to NTP and is supported by major public time services; prefer it where clients support it.

## Fault tolerance and failure recovery

- Recovery is often the most important part of security engineering and the most neglected. Research focuses on confidentiality and integrity, but real businesses spend far more on availability and recovery (redundant sites and networks) than on integrity controls, and more on integrity than on encryption. Burglar alarms, electronic warfare, and DDoS defence are all about availability.
- Definitions: a **fault** may cause an **error** (incorrect state), which may lead to a **failure** (deviation from specified behaviour). Resilience combines fault detection, error recovery, and failure recovery. Track mean time before failure and mean time to repair.

## Failure models

- Model malicious failure as **Byzantine**: some of n generals are traitors sending conflicting messages. With unsigned messages, agreement is possible only if n ≥ 3t + 1 (Lamport, Shostak, Pease); with three generals and one traitor, the loyal two cannot tell who lied. If messages are signed, a traitor cannot tell different stories to different peers: end-to-end authentication changes what is achievable. Practical Byzantine fault-tolerant algorithms exist (Castro and Liskov).
- Components that give wrong answers are much harder to build on than components that stop. Prefer **fail-stop** behaviour, and make faulty components quick to identify and exclude.

## Redundancy and fail-stop, and their side effects

- Constrain failures with redundancy and fail-stop processing: bank batch jobs halt on an out-of-balance result; duplicated CPUs compare outputs and go open-circuit on disagreement (fault-tolerant multiprocessors from the Space Shuttle work, later Tandem and Stratus, and today dual-core safety processors in cars and aircraft). Hyperscale providers achieve the same with commodity machines and software that fails over servers, racks, and data centres.
- Redundancy has costs. Banks left Stratus because unfamiliar software tooling caused more outages than the hardware redundancy saved. Fail-stop designs may be easier to push into denial of service (from the 2nd edition).
- Replicas multiply confidentiality exposure: any compromised site or tapped inter-site link leaks data, and data that must be destroyed (including under court order) has to be purged from every copy and backup. Replication gives integrity and availability; tamper resistance also gives confidentiality, which is why commercial and military systems lean differently (from the 2nd edition). Today the commonest cloud failure is developers misusing provider access controls and leaving data world-readable.
- Redundant checks can produce false alarms: a misaligned card reader introduced bit errors that cancelled in the simple checksum but failed the cryptographic check, so a genuine card was declared forged and its holder was arrested and beaten. Know which check detects error and which detects forgery, and how each fails.
- People mismanage redundancy under stress: novice pilots are more likely to die from an engine failure in a twin than in a single; a pilot may trust the broken one of three instruments; the 737 MAX crashes involved software reading one of two sensors and crews untrained for the failure. Redundancy is no cure for poor design or usability.
- Do it properly: enumerate use and abuse cases, all accidental and induced failure modes and alarm combinations, decide who handles each and how, write a safety and security case, and have it independently evaluated (from the 2nd edition).

## What resilience is for

- Be clear about the purpose and the incentives of each party, and whether resilience stays inside one organisation or crosses boundaries.
- Internal replication makes a server more trustworthy: RAID, rack-scale failover, hot spares; at scale recovery must be automated. Threshold cryptography across geographically separate servers (AT&T's Rampart) and **proactive security** that refreshes key shares on a schedule, whether or not an attack is known, defeat attackers who compromise servers one at a time and wait; this suits CAs and warships that must survive partial damage (from the 2nd edition).
- Cross-boundary resilience is harder: a service must assume some clients cheat and may rely on several sources that disagree (voter rolls, credit bureaux, licence databases), much like sensor fusion under jamming. Demanding two proofs of address excludes poor people who lack utility bills (from the 2nd edition).
- The **direction of mistrust** shapes protocols: a server facing untrustworthy clients and a client facing unreliable servers each want to control message flow to contain denial of service. A client facing several flaky servers may prefer a protocol that lets it reuse old tickets, so a "bug" becomes a feature; protocols fail when the designer and the party who bears fraud losses differ (from the 2nd edition).
- **Security renewability**: put the secrets in a cheap replaceable token (bank cards, pay-TV smartcards, SIMs) so you can upgrade or recover from total key compromise by mailing new tokens, including out-of-cycle to affected customers.

## Levels of redundancy

- As with access control, higher levels are more complex and less reliable.
- **Hardware redundancy** (duplicated components, RAID) does nothing against malicious software or an intruder exploiting a bug.
- **Process-group redundancy** (copies on separate servers in separate places, outputs compared) stops an attacker who physically subverts one machine, but not an authorised user or authorised bad software ordering a deletion.
- **Backup** (periodic checkpoints on media that cannot be overwritten, plus journals) recovers from destruction and from logical attacks such as time bombs and ransomware. Serious ransomware gangs now encrypt quietly and wait so several weeks of backups are also poisoned; keep immutable, offline, long-retention copies and verify restores.
- **Fallback** is a less capable alternative mode (manual card imprinters when terminals fail), redundancy at the application layer. Backup is not fallback.
- These mechanisms do different jobs: redundant disks do not stop a programmer deleting accounts; backups do not stop one who slowly corrupts data; neither protects confidentiality; and encryption does not help when the data centre burns. Real plans combine them.
- Test recovery for real. Annual weekend failover drills limited 1980s bank confidence; a 1990s supermarket cut power to its main site unannounced each year and required the backup within 40 seconds; chaos engineering (randomly killing machines, racks, or data centres) tests continuously; at hyperscale, constant failures force resilience anyway. If you buy cloud resilience, know precisely which failures the provider handles, the outage hours its standard SLA allows, and capacity limits of smaller or government clouds.
- Map dependencies outside your supply chain. In the 2001 UK fuel strike, nurses got fuel but teachers did not; schools closed, nurses stayed home with children, and hospitals shut. Interdependence makes contingency planning ever harder.

## Denial of service

- Denial of service is often one step in a larger plan: knock out a security server so others fall back on cached credentials, or swamp a host and have a subverted machine impersonate it.
- Strongest defence: deny the attacker a target. Anonymous or interchangeable principals (equivalent servers behind a load balancer, no name service revealing which matters) blunt selective attacks.
- Network floods are hard for a host to resist; move to providers with large capacity and filtering, or have the attacker traced and arrested. DDoS emerged against an ISP in 1996, became extortion against online bookmakers (tens of thousands of dollars per demand), was beaten first by moving to large content-delivery networks and finally by bookmakers collectively refusing to pay and police arresting the gang. By 2018 "booter" or "stresser" services sold 100 Gbit/s floods for a few dollars, mainly to gamers; an FBI takedown of fifteen sites cut DDoS volume for months.
- **Forced fallback**: attackers deny the strong mode to force the weak one. Chip cards fail at about 1% a year and some foreign cards lack chips, so terminals fall back to the magnetic stripe; criminals skim card data and write it to cards with deliberately killed chips. Networked burglar alarms that fall back to bells nobody heeds are similarly weak if the attacker can cut the network (from the 2nd edition). Make fallback modes no weaker than necessary, rate-limit and monitor them, and refuse fallback where possible.
- Current note: cloud-scale DDoS protection (anycast scrubbing and CDN fronting) is now a standard purchase; design origins so they are reachable only through the protection layer.

## Naming

- Naming is a nuisance in ordinary systems and a hard problem in secure ones. A certificate saying "the person named X may administer machine Y" is nearly useless once there are dozens of people called X; names exist in contexts.
- Namespaces may be hierarchical or flat, and the forms (job and employer, email address, passport number) are different kinds of thing; linking them creates problems.
- More names mean more dependencies. A certificate that simply authorises a key to administer a machine is a **bearer token** like a door key. Tying it to a person's government ID adds the ID system as a dependency (and gives a government an incentive to issue a false passport in your name). Post-9/11 demands for photo ID everywhere added new failure modes to many systems.
- Global flat namespaces are growing as a few large platforms become everyone's login; they solve some naming problems but not all.

## Needham's naming principles

- Name resolution follows **rendezvous**: the exporter advertises a name somewhere, the importer searches for it (phone books, directories).
- **Names exist to share changeable data.** Do not link identifiers (bank account to phone number) unless the data must be shared between those systems.
- **Name resolution is itself a distributed system**, with all its problems. Linking a bank's payment confirmation to a phone number makes the bank depend on the phone company: SIM-swap fraud and Android malware steal one-time codes, and the phone company and platform lack incentive to stop it.
- **Do not assume a fixed number of names will suffice.** IPv4 exhaustion is famous; the card industry's costliest upgrade was from 13- to 16-digit card numbers.
- **Global names buy less than you think.** Local names must still be mapped to and from the global one; the global name service is itself a large, attackable, sometimes failing system.
- **Names imply commitments; keep schemes flexible enough for reorganisation.** UK government email keys derived from email addresses had to be rebuilt after each departmental reshuffle.
- **Names may become access tickets.** Assume today's identifier is tomorrow's password: Norway's public ID number became a de facto password and had to be made private; US Social Security numbers likewise; a defence department's "non-sensitive" substitute number was soon used as an authenticator. Sometimes roles are ambiguous: in "surname plus badge number" at a car park, the surname was the secret, since badge numbers were visible on windscreens.
- **Make incorrect names obvious**, so caching can be liberal: check digits on card numbers allowed offline acceptance; certificates on chip cards do the same better; crypto and security printing make names resistant to spoofing. Irish police logged dozens of offences against "Prawo Jazdy", Polish for "driving licence".
- **Consistency is hard and often fudged.** Replicated directories may refuse reads or writes depending on how many are reachable; barcodes carry different descriptions in each supply-chain database; recalls must propagate in time.
- **Do not get too smart.** Phone numbers proved more robust than email addresses as keys for secure messaging (Signal and WhatsApp versus PGP), and attempts to replace card numbers with certificates (SET) failed while mobile money used phone numbers.
- **Bind late where you can**, avoiding hard-coded addresses and file names in favour of configuration or DNS, but recognise that secure systems want stable, accountable names and that every late-binding service is an attack point. Plan how devices are personalised with names, including names of services they depend on such as NTP, and how those are updated.

## What else goes wrong with names

- **Zooko's triangle**: no naming system is globally unique, decentralised, and human-meaningful all at once; pick two. URLs are unique and meaningful; PGP keys and Android's self-signed app certificates are unique and decentralised; human names are meaningful and local but collide at Internet scale. Social networks show names need not be unique at all: context (friends, photos) distinguishes people, which is decentralised and meaningful, though it locks users into the platform (from the 2nd edition).
- **Naming is not identity.** Identity is a claim that two names refer to the same principal (a symbolic link). Land registries must handle sellers who changed names through marriage, gender transition, or a switch to a middle name.
- Two identity-fraud goals: impersonate anyone (mule accounts for laundering) or impersonate a specific person (SIM swap to loot a CEO's bank account). Two utility bills are easy to fake; photo ID turns the check into a chain of links between the bank, the passport office, and the birth register, and **recursion gives attackers a choice of targets**: pre-issue passport fraud using genuine citizens' birth records, applications in the names of the dead. A virtual world accepted a dead rapper's expired licence number as proof of age.
- **Institutional failure**: deportees returned with genuine passports in new names, so the receiving state began iris-scanning visitors; many states now issue biometric visas rather than trust foreign passport issuers.
- **Lost originals**: paper registers get lost and impersonators exploit the gaps; long-term preservation of digital records is unsolved (formats and platforms die), so prudent states keep paper originals of record. Treat "put it on a blockchain" as no answer.

## Cultural assumptions

- Rules differ: some countries let people use any name they like, others forbid or register aliases; civil registration is political and religious. Incompatible rules hurt migrants, tourists, and firms with foreign customers.
- People legitimately have several names: authors and academics publishing under former names (a professor was asked yearly why she had not published, because payroll used her married name), people leaving a married name or fleeing abuse, trans people, religious converts. Linking systems spreads these conflicts (library and campus ID cards keyed to payroll names).
- Name structures vary: Hong Kong English and Chinese given names in different positions; mononyms in South India, Indonesia, and Mongolia; Indian initials for place and father; Russian patronymics; Icelandic patronymics and matronymics with no surname; names that change on having children. Forcing these into first-name/surname fields offends and corrupts data.
- ID-card cultures differ: whether a country was ever conquered predicts ID cards better than language. German card numbers are document numbers that change on reissue; Icelandic ID numbers are static (birth date plus digits) and embedded in bank account numbers.
- In many countries registration and ID issue are political tools: hard registration for disfavoured groups, reissue before elections, bribery through delays, unregistered majorities, stateless children. Rich countries do it too (onerous voter registration; the UK Windrush deportations of legal residents lacking paperwork). Keep a service-oriented ID separate from legal identity or citizenship; entangling them causes pain.

## Semantics, uniqueness, stability, and restrictions

- **Changing the key of a record changes its meaning.** A bank that re-keyed customers by name and address, to link accounts for marketing, mailed a man's statement for his mistress's account to his wife. Anonymous transit cards, pensioners' bus passes, and store loyalty cards drift towards being linked to bank accounts and identities over time.
- **Uniqueness**: surnames were imposed as travel grew and paper letters replaced bearer tokens; online growth outpaced social adaptation. Cryptographic names (hashes of keys, attributes, content, or biometrics) make names unique and non-reusable, which matters because expired domains are bought and abused.
- **Put uniqueness in the right place.** A bank took transaction sequence numbers from pre-printed stationery; a corrected second £10m payment reused the first's number, so SWIFT discarded it as a duplicate. Generate idempotency and deduplication keys per logical operation, not per form or retry.
- **Stability**: addresses change constantly (a quarter of a town's phone-book entries yearly); in an encrypted-email directory, changed email addresses, not lost keys (which caused none), drove updates. Mobile numbers and big-provider email addresses are now more stable, but some providers reissue addresses. Separating names from addresses cleanly is often impossible in layered hierarchies.
- **Kent's law**: the more uses a credential lists, the sooner it becomes useless. Composite keys such as email plus card number are fragile, because people have several of each.
- **Pseudonyms** have legitimate uses (young people's online names, per-site email addresses against spam); some agencies resist them.
- **Restricted names**: some identifiers are legally restricted (social security numbers); customers abandon sites that demand too much. Hospitals using patient numbers for pseudonymous research hit trouble when mergers or policy forced uniform identifiers. Legal definitions matter: UK law treats as traffic data only what identifies the machine contacted, roughly the URL up to the first slash, so search terms in URLs need content-level authority.

## Types of name

- Names refer to persons, machines acting for them, organisations, roles ("officer of the watch"), groups, and compounds: principal in a role, delegation (Alice for Bob), and conjunction (Alice as branch manager plus Bob as a branch accountant), which often encodes access rules.
- Names also identify services and channels (wires, ports, keys). The same person in different roles (game player versus system administrator) should be different principals; separate "Alice in person", "a program on Alice's laptop", and "a program acting for Alice in the corporate cloud", especially with personal devices at work.
- Analyse tensions through business incentives: business wants your card number (to get paid), government wants your passport number (to identify you uniquely). Incentives indicate whether a scheme should be open or closed, local or global, stateful or stateless, and whether its maintainers bear the cost of failure.
- The same problems apply to keys, product codes, document IDs, file names, and URLs, and to network names: DNS round-robin, anycast, and router failover protocols that move IP and MAC addresses. Scope names carefully, know who controls the names you depend on and how slippery they are, and stay dependable despite them.
- Make revocation of a user's access possible by cancelling one purpose-specific identifier without breaking unrelated functions; give each principal an identifier used for nothing else, and expect pain when merging systems with incompatible naming.

## Related

- `../Protocols/protocols.md` — replay, freshness, and concurrency attacks on protocols.
- `../AccessControl/accessControl.md` — TOCTTOU races, capabilities, and revocation at the OS level.
- `../Cryptography/cryptography.md` — signatures that make Byzantine agreement easier; certificates and CAs.
- `../Economics/economics.md` — liability games, incentives, and who bears the cost of failure.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — double-entry invariants, settlement, and payment reversal.
- `../../InDepth/MultilevelSecurity/multilevelSecurity.md` — cover stories and clearance-aware queries.
- `../../InDepth/LocksAndAlarms/locksAndAlarms.md` — alarm systems, fallback, and anonymity against selective attack.
- `../../InDepth/ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — deciding which inputs are jammed or false.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — DDoS, PKI problems, and network naming.
- `../../InDepth/Biometrics/biometrics.md` — biometric identifiers and identity checks.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — traffic data, ID cards, and naming in law.
