---
name: security-copyright-and-drm
description: "Copy protection and digital rights management: software licensing and its attacks, free and open licences, pay-TV conditional access and key revocation, DVD and Blu-ray protection, broadcast encryption and traitor tracing, DRM on general-purpose computers, software obfuscation and RASP, game anti-cheat, peer-to-peer enforcement, semiconductor IP protection, watermarking and steganography and their attacks, copyright policy, and accessory control, based on Chapter 24 (Copyright and DRM) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when building licence checks, product activation, protected media playback, anti-cheat or anti-tamper code, app self-protection on rooted devices, watermarking or content fingerprinting, consumable or accessory authentication, or choosing an open-source licence, or when the user mentions DRM, licence keys, dongles, Widevine, FairPlay, EME, obfuscation, RASP, watermark, steganography, DMCA, takedown, right to repair or printer cartridges."
---

# Copyright and DRM

Copy protection tries to make a general-purpose computer, owned by the very person you distrust, refuse to copy bits. That fight is technically unwinnable in pure software and politically costly, and the content industries that demanded DRM lost market power to the platforms that ran it. Treat DRM-style mechanisms (licence checks, obfuscation, anti-cheat, app self-protection, accessory authentication) as renewable, time-buying measures whose real security comes from keeping critical function somewhere the user cannot reach (a server, a secure element, an enclave), from planned recovery after compromise, and from the law and business model around them. Weigh the collateral damage to users, competition, privacy, and sustainability before you build one.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Keep secrets and decisive logic where the user cannot reach them**, on a server, secure element, or enclave, because pure client-side protection gets cracked.
- **Treat licence checks, obfuscation, and anti-cheat as renewable, time-buying layers**, with an owner, a maintenance budget, and a plan to move and change the protected code.
- **Design recovery before compromise**, using per-device keys, revocation that can target one device, and dormant features you can switch on later, and actually rotate keys.
- **Put bulk protection in cheap long-lived parts and key management in cheap replaceable tokens**, so a break means replacing tokens rather than whole devices.
- **Send each game or app client only the data it is entitled to see**, and validate its actions on the server.
- **Make licence failures degrade features, never lock, destroy, or hide customer data**, and never ship protection that conceals itself or harms the host.
- **Use keyed transform-domain marks with error correction for watermarking**, and test them against compression, geometric distortion, averaging, and collusion.
- **Weigh the collateral cost before building accessory or consumable locks**, allowing repair, interoperability, and emergency supply, and minimising the usage records the system keeps.

### Red flags

- Licence or protection logic that runs entirely on the client with secrets embedded in the binary, and no plan for when it is cracked.
- A licence mechanism that can freeze or destroy customer data in a payment dispute.
- Protection code that hides itself, installs drivers or rootkits, or breaks other software.
- Game or app servers sending clients data they should not see, then relying on client integrity to hide it.
- Obfuscation or RASP bought on a vendor's claim of unbreakability, with no renewal budget.
- One content or processing key shared across many titles or devices, or revocation designed but never exercised.
- Watermarks in least-significant bits, or a publicly available detector that doubles as a removal oracle.
- Fingerprints that tie downloaded content to an identifiable purchaser without telling them.
- Consumable or part authentication that blocks repair, interoperability, or emergency supply, especially in medical or safety equipment.
- Rights or usage logs retained as a detailed per-user profile.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Where the critical function lives | Keep secrets and decisive logic server-side or in secure hardware; client holds only what it may reveal | Review shows no long-term secret in the client; tests confirm the server rejects forged client claims |
| Server-authoritative state for games and apps | Send each client only entitled data; validate actions server-side | Tests confirm hidden state never leaves the server; anomaly detection flags impossible actions |
| Renewal and revocation plan | Per-device keys, revocation lists or trees, update channel for protection code | Drill: revoke a device key and rotate content keys; confirm others still work |
| Licence failure behaviour | Degrade features, never lock or delete user data; offline grace periods | Tests for expired, missing, and disputed licences show data remains accessible |
| Obfuscation and app-integrity layer | Platform attestation first; RASP as an extra layer with a maintenance owner | Red-team engagement with time budget recorded; findings tracked to renewal |
| Watermarking or fingerprinting | Keyed transform-domain marks with error correction, or server-side content recognition | Robustness tests against compression, geometric distortion, averaging, and collusion |
| Accessory or consumable authentication | Justify by safety or anti-counterfeiting; allow interoperability, repair, and emergency override | Legal review per market; tests confirm third-party and refilled parts still work where required |
| Open-source licence and contributor terms | Licence file, contributor agreement, ownership clauses for staff and contractors | Dependency licence scan; review of compatibility with the chosen licence |
| Privacy of usage records | Minimise and expire play, read, and licence logs | Review of retention jobs and data flows to third parties |

## Why it still matters

- The 1990s and 2000s copyright wars ended with streaming subscriptions, where access control is simple because content never leaves the server unprotected for long.
- The techniques live on: ebook DRM, FairPlay, browser Encrypted Media Extensions, game anti-cheat, protection of user data on cloud platforms, runtime application self-protection (RASP) for banking apps on rooted phones, and cryptographic accessory control in printers, consoles, tractors, and medical devices.
- Copyright and censorship share machinery. Filters that ISPs install to block infringing downloads can block political material too. Laws that protect anti-circumvention mechanisms (the US DMCA and EU directives) have been used to stop cartridge refilling, repair, and security research.
- The basic DRM design: encrypt the content once, then deliver per-user licences that carry the content key encrypted to the user, plus rights statements in a rights-expression language that a trusted player is expected to obey.
- Rights-management servers learn everything each user reads, watches, and hears. Streaming moved that record from licence servers to streaming services; the privacy problem remains.

## Software protection

- Early protection was unnecessary: software came bundled with hardware or service. Disputes were about departing programmers; resolve them with software birthmarks (distinctive implementation quirks), the ancestor of code stylometry and malware authorship attribution.
- Minicomputer-era enforcement: check the processor serial number, or use a time bomb that demands an unlock code. Such schemes worked because the person who saw the message rarely understood it, not because they were strong.
- Microcomputers lacked serial numbers, so vendors added, created, or harvested uniqueness:
  - Dongles: from a bare serial number, through challenge-response, to devices that execute part of the program.
  - Install tricks: deliberately bad disk sectors, or customised master diskettes. Distinguish protecting the copy from protecting the master; users need backups, so the goal is often copy generation control (copies allowed, copies of copies not).
  - Licence servers: a network-shared dongle that supports concurrent-seat licensing and multiple vendors.
  - Machine fingerprinting: tie the licence to a configuration of hardware identifiers. Ad trackers use the same technique.
- The generic attack is to step through with a debugger and patch out every call to the protection routine. Hobbyists did it for sport, and paying customers preferred cracked copies because they were easier to back up. The only durable fix is to move critical code somewhere uncopiable (dongle, server, cloud), which is also why closed platforms run only signed code.
- Psychological measures help at the margin: display the registered owner's name in the product, stamp downloads with the licensee's institution. Vindictive measures (trashing the user's disk when a debugger is detected) are reckless.
- Most mass-market vendors gave up on technical protection because: it is broken for fun anyway; it interferes with backup, recovery, and other vendors' products; licensing to the user versus the machine breaks one common practice or the other; antivirus tools flagged its tricks; harassing small users does not pay; some piracy builds the user base; and low prices beat piracy.
- They turned to law: copyright arises automatically, but criminal liability usually needs commercial scale, so enforcement targets large organisations through audits and trade associations. The law also limits vendors: using an unlock mechanism to freeze a customer's system over a disputed invoice earned a developer a criminal conviction for unauthorised modification. Never weaponise licence enforcement against customer data.
- Online registration, then automatic updates, made unlicensed copies unattractive and counterfeits detectable through duplicate serial numbers. Software as a service is the end state: nothing to copy, no frozen version, and strong lock-in through the customer's data.

## Free software and free culture

- Vendors stopping source distribution provoked the free software movement. Free software means the freedom to run, study, change, and redistribute. The GPL requires derived works that are distributed to carry source under the same licence (copyleft); BSD-style licences allow any use. Both are needed because otherwise every contributor's copyright becomes a veto.
- Choose a licence deliberately: permissive if you want maximum use, copyleft if you want improvements to stay in the commons, attribution licences for academic work. Creative Commons parametrises sharing, commercial use, attribution, derivatives, and share-alike for non-software works.
- Put a written agreement on who owns code written by employees and contractors; ownership rules differ by country and by contract type.
- Open infrastructure mattered strategically: an open web server stopped one vendor controlling both ends of the early web.
- Section 230 of the US Communications Decency Act shielded platforms from liability for user content, enabling the large platforms and pushing enforcement onto notice-and-takedown and individual users.
- Business models that work with digital copying: freemium, services, advertising, data monetisation, live performance. The film industry's collapse into subscription retail confirmed that the answer was a new model, not stronger locks.

## Books, music, video, and pay-TV history

- Each new medium (lending libraries, cassette tapes, video rental) first terrified publishers and then grew their market. Expect that pattern before investing heavily in prevention.
- Technical anti-copying gimmicks (a spoiler tone on a record, spurious sync pulses on video) were easy to defeat. Mass counterfeiting of packaged goods becomes an industrial counterfeiting problem, fought with field investigators and supply-chain tracing.
- MP3 and broadband removed the protection that file size used to give digital audio.

### Pay-TV conditional access

- Requirements: geographic rights, censorship constraints, pay-per-view events, and disconnection of non-payers.
- Architecture to copy: bulk scrambling in a cheap, long-lived custom chip; key management in a cheap replaceable token (smartcard). The station embeds entitlement messages in the stream; the card interprets them and returns short-lived control words that the box uses to descramble. When the system is hacked you replace cards, not boxes.
- Early analogue scrambling fell to an oscilloscope and patience. Cut-and-rotate line scrambling looked fine until signal processing exploited the redundancy of video and recovered pictures without any keys, a complete break regardless of key management. Never rely on a transform whose output stays highly redundant.

### Attacks on hybrid scrambling, and the defences that worked

- Bandwidth for entitlement messages was tiny, so systems sent deny messages rather than per-subscriber allow messages.
- Protocol attacks: every box receives the same control word, so one person can log and publish the control-word stream for others to decrypt recordings later. Blockers filtered out the messages that would have disabled a card, so users could cancel and keep watching.
- Cryptanalysis: a multiplexed shift-register keystream generator meant to need about 2^59 guesses had a divide-and-conquer shortcut. Composite keystream generators are rarely as strong as their key length.
- Key leakage: a master key was recovered from a discarded PC's disk. Treat retired hardware as a key-material leak.
- Commercial pirates reverse engineered cards by microprobing. Card reissue was slow and costly relative to subscription revenue, so operators needed in-field countermeasures:
  - Executable entitlement messages that let them upgrade fielded cards and feed any behavioural difference between genuine and clone cards into the key derivation, so clones produced garbage.
  - Tree-based group keys that let them revoke one leaked card key with a few dozen broadcast messages even across millions of subscribers.
  - Sting offers that revealed which viewers were using pirate cards.
  - Timing: let a pirate build a customer base, then kill his cards to destroy his credibility, but not so late that he becomes a well-funded persistent problem. Pirates race to market and ship buggy products too.
  - Design in dormant features that can be activated after a compromise, as banknote printers do.
  - Finally, proprietary crypto in silicon (reducing capable labs to a handful, many then hired), plus relentless private prosecution of the main pirates.
- Digital broadcasting kept the same card architecture with a block cipher over the stream. The common scrambling algorithm leaked despite NDAs; piracy shifted to card cloning. Pay-TV peaked and lost to broadband subscription services.

## DVD, HD-DVD and Blu-ray

- DVD protection was bolted on in a rush. Region coding was undermined because every player maker wanted to be the second least secure on the market. The disc cipher had a 40-bit key for export reasons and an effective strength around 16 bits. A teenager reverse engineered it; legal suppression turned the decryption code into protected speech on T-shirts and spread it further. The consortium's refusal to license players for Linux made a crack inevitable.
- Lessons: rushed designs, export-weakened keys, misaligned incentives (the maker of the device does not bear the loss), and excluding a large user community all guarantee failure.
- Broadcast encryption (from the 2nd edition): give each player a set of keys from a structured pool so content can be encrypted for all players except revoked ones. AACS gave players many device keys and used a media key block and subset-difference trees so a studio could revoke one player rather than one whole manufacturer. In practice keys were extracted from software players' memory and published, and many discs shared one processing key, so each leak unlocked everything until the next rotation. Revocation granularity is worthless if issuers do not actually rotate keys.
- Traitor tracing (from the 2nd edition): make each copy unique so a leak identifies its source. It works well for small distributions, such as individualised awards screeners whose leaker was identified and fined. For mass-produced discs, uniqueness must be added during decryption: alternate segments encrypted under different keys so each player assembles a distinct variant.
- Self-protecting content (from the 2nd edition): Blu-ray's SPDC put a virtual machine in each player that runs title-specific protection code written by the studio. This aligns incentives by letting the party that bears the loss respond directly, blacklisting leaky players or degrading output per title. Where the defender and the platform vendor differ, give the defender a renewable hook.
- High-density discs were then made irrelevant by broadband and cheap flash storage.

## DRM on general-purpose computers

- From the content owner's view the PC owner is the enemy, and perfect digital copies scale without limit. The computer industry said DRM on open platforms was impossible; the content industry had more political influence and forced it anyway.
- Windows Media rights management followed the pay-TV pattern: content encrypted once, per-user licences from a licence server, key management in an individualised black-box component replaced through updates when hacked. Licence acquisition can happen silently, which is a privacy concern.
- Trusted Computing aimed to build DRM into the PC; it failed commercially but produced TPMs for measured boot and the enclave technologies in Arm and Intel processors.
- Information rights management for documents (read but not copy, expire after a month) failed across organisational boundaries; inside a single cloud suite it is now easy. Expect use-control to work within one ecosystem and fail across them.
- FairPlay and similar systems wrap content keys under per-device public keys with server-side backup; cracking tools appear and are patched in turn.
- Abusive DRM: a music label's CD protection installed a hidden rootkit that blocked other players, was classed as malware, and even infringed others' copyrights. Never ship protection that hides itself, degrades the host, or cannot be removed.
- Browser DRM was standardised through a sandboxed content module and an API to licence servers; browsers must license a proprietary module, which disadvantages open-source browsers.
- Customer-held-key cloud encryption is DRM-like; ask whether the provider's control of the surrounding access-control stack still lets lawful-access demands reach the data.

## Software obfuscation and RASP

- Where critical function cannot move to a server or secure hardware, obfuscation is the remaining tool. Current uses include protecting keys in banking and authenticator apps on rooted or jailbroken phones (regulators in Europe increasingly expect this) and protecting apps on second-hand, unpatched Android handsets.
- Theory says general-purpose obfuscation with strong guarantees is impossible; practice asks whether it is good enough for a while.
- Practical approach: renewal. Move and change the protected code regularly, as media players did and as malware packers do with polymorphic wrappers. The 2020 state of the art for protecting a crypto engine is a custom virtual machine with an odd instruction set, itself obfuscated.
- Evaluation is the weak point. A tester failing to extract a key in two weeks says nothing about an expert with a month; a vendor once boasted that a top lab could not break its obfuscated player, and a determined individual broke it shortly afterwards. Expect a market for lemons; treat vendor claims with suspicion and budget for continual maintenance by capable staff.
- Lightweight obfuscation that ships with mobile toolchains shrinks and renames bytecode; treat it as a size optimisation that adds mild friction, not as protection.
- Current note: Platform attestation (Android Play Integrity, Apple App Attest) has become the usual first line for mobile app integrity, with RASP as an additional layer; both are still bypassable on devices the attacker controls.

## Gaming, cheating and anti-cheat

- Moving game logic to servers solved most copy protection; the residual problem is unfair advantage, and the perception of cheating harms operators almost as much as cheating itself.
- Cheating classes:
  - Banned collusion over side channels (as in card games). Detect statistically after the fact, as human tournament juries do.
  - Attacks on opponents, such as DDoS-for-hire to knock rival team members offline at the critical moment.
  - Exploiting the game's networked physics: latency compensation creates advantages for laggy players; players now induce artificial lag deliberately.
  - Client automation: auto-fire, aimbots hooking packets, graphics drivers, or the client; wall hacks that make walls transparent. These exist because servers send every client raw positions of all players.
- Defences: send each client only what it is entitled to see; validate actions server-side; anti-cheat guard software using antivirus-style hooking detection; platform DRM that also blocks resale; and server analytics to detect cheating after the event.
- Virtual economies (from the 2nd edition): game currency and items trade for real money, so farming, account takeover, stolen-identity account farms, money laundering, gambling, and payment-regulation concerns follow. Design in-game economies with fraud controls as if they were payment systems.
- Open question: anti-cheat engines are deeply privileged and collect a lot from players' machines; check what they collect, where it goes, and whether that is lawful.

## Peer-to-peer systems

- Napster's central index was sued out of existence; successors borrowed censorship-resistant designs to remove any central point. Censorship-resistant storage (scattering encrypted fragments so hosts cannot tell what they hold) was motivated by a cult using copyright claims to unmask an anonymous whistleblower through a remailer operator.
- Enforcement tactics: walk the network with modified peers to identify uploaders, mass lawsuits against individuals, poisoning networks with damaged files, and alleged denial-of-service. A leaked email archive showed one enforcement contractor attacking millions of users for monthly fees. An ISP allegedly forged TCP resets to kill file-sharing connections, raising net-neutrality and legitimacy concerns.
- Some jurisdictions host extortion-style litigation against families. The decisive regime now is platform notice-and-takedown.

## Hardware design rights

- Licensed chip and FPGA designs face overbuilding (licensee or contract factory, or both, producing extra units) and undeclared reuse in other products.
- FPGA vendors offer encrypted bitstreams against the first problem; the second is harder because design tools sit inside the trust boundary and customers must evaluate and debug designs.
- Side-channel forensics (power and timing signatures, sometimes deliberately designed in) can reveal whether a suspect chip contains a given component, the same technique used to hunt hardware Trojans.
- These risks push IP vendors to license only to large firms, which hurts startups.

## Information hiding

- Terms: watermarks are hard-to-remove copyright notices; fingerprints are hidden serial numbers identifying a buyer; steganography hides the very existence of a message. The model: two prisoners communicate through a warden who punishes any detectable hidden message; the method is known, security rests on a shared key.
- Steganography resembles low-probability-of-intercept radio; robust marking resembles anti-jam communication and runs at lower bit rates. Spread spectrum moved directly from electronic warfare into watermarking.
- Visible marks (a channel logo, a licensee stamp on a PDF) also deter.
- Some sellers avoided fingerprinting downloads because it exposed honest buyers to legal hazard.

### Copy generation management

- To close the analogue hole, a scheme proposed marking content as never-copy, copy-once, or free, with compliant recorders rewriting copy-once to copy-no-more. A hash-chain construction let a compliant device verify a ticket against the embedded mark and record only a weaker ticket to the new copy. It shipped in one disc format and was a pain for developers.
- Watch both error rates: a false "never copy" detection on a family video is a serious failure, so the false alarm rate matters as much as missed detection.

### Embedding techniques

- History: hidden tattoos, wax tablets, two-font bit encoding, grille masks, microdots. Traffic security has long been valued above content secrecy.
- Least-significant-bit hiding is statistically detectable, trivially stripped, and destroyed by lossy compression. Avoid it.
- Better: keyed selection of locations (a modern grille), touching only a small fraction of samples so that a re-embedding attack corrupts few bits, plus error-correcting codes.
- Patchwork embeds one bit by raising one keyed subset and lowering another, detected statistically, similar in spirit to differential power analysis.
- For many bits under heavy distortion, use keyed spread-spectrum sequences in a transform domain, with perceptual shaping that hides the mark in busy regions.
- Media-specific tricks (shifting text lines, sub-threshold echoes) have proved less robust than generic keyed transform-domain methods.

### Attacks on marking schemes

- Proving ownership in court was a non-problem; contracts and release forms do that.
- Many designs ignored Kerckhoffs' principle. If marks must be revealed in court with their keys, use multiple keys.
- Colour printers embed nearly invisible yellow-dot machine identification codes, originally secret, later reverse engineered; tools now strip them so leakers can sanitise documents. These codes have identified at least one leaker.
- Averaging frames removes a constant mark; comparing input and output of a marking device reveals it; collusion among several differently marked copies strips per-device marks placed at discrete points.
- Public-key style marking (anyone verifies, one party inserts) is very hard: you cannot sign an image without changing it, and a public detector becomes an oracle for removing the mark by small iterative changes.
- Steganalysis broke most proposed schemes within a year for over a decade.
- Mosaic attack: cut an image into tiles that render identically on a page but defeat the detector.
- Geometric distortion (tiny random stretch, shear, rotation, as from print and scan) defeats most schemes and became the standard robustness benchmark; audio marks fall to sample jitter and resampling.
- Robust marking remains hard once the detector is public.
- What actually killed watermarking for streaming was latency; services moved to content recognition: audio fingerprint matching, platform content ID databases that let rights holders monetise or block, and hash matching against known abuse imagery.

### Other applications (from the 2nd and 1st editions)

- Fragile marks embedded at capture can reveal later tampering with photographs.
- Embedding patient identifiers in medical images can stop images becoming separated from records through format conversions.
- Privacy uses (from the 1st edition): steganographic file systems give deniability, since without the right name and password an attacker cannot even tell whether a hidden file exists; hidden volumes in disk encryption tools follow this idea. Their weakness is an observer who compares snapshots over time. A deniability tool that only dissidents use is itself incriminating.
- Abuse control without identity (from the 1st edition): bait addresses and short quarantine delays catch spammers; rate limits on pseudonymous accounts limit abuse. Most real-world untraceability comes from shared lines and poor logging, not from anonymity tools.

## Policy

- Laws strengthened rights holders (term extensions, anti-circumvention, enforcement directives) while platform immunity let US information firms grow. Notice-and-takedown lets owners force removals; counter-notices exist, but hosts often just terminate customers. Takedown volumes are enormous, dominated by a few rights holders, and many requests target irrelevant or non-infringing links, which becomes censorship when used against political speech.
- Technical controls replace legal exceptions such as fair use (for example a library map service limiting print copies), creating "paracopyright". Vendors who control the platform effectively write copyright policy: an ebook vendor silently deleted purchased books from customers' devices. Buying digital content usually buys a revocable licence.
- Copyright now touches everyone, and ordinary life produces technical infringements constantly; it was tolerable only while unenforced. Streaming payouts proportional to plays rather than per subscriber concentrate income on megastars. Purchase and listening records create subpoena-able profiles and get used for marketing, sometimes contrary to stated privacy policies.

### The IP lobby

- A coalition of pharmaceutical, entertainment, luxury goods, and software firms pushed TRIPS and the WIPO treaties, then anti-circumvention laws. Researchers were threatened or arrested for publishing circumvention work, and a paper on a broken music watermark (after a public cracking challenge) prompted litigation; books on console hacking were dropped by nervous publishers. Digital-rights NGOs grew in response.
- An attempt to criminalise patent infringement in Europe failed once generic drug makers, retailers, and finally tech firms opposed it. Only an equally powerful opposing lobby stops a powerful lobby.
- Ever-longer copyright terms break the bargain behind copyright and do not solve preservation; digital archiving is expensive, deposit libraries struggle, and public archives fight publishers in court.

### Who benefits

- Economic theory predicts that a technical link between two industries benefits the more concentrated one. Platforms were more concentrated than record labels, so stronger DRM transferred power to platform owners, as happened. When you build lock-in mechanisms for a partner, expect them to entrench whoever controls the platform.

## Accessory control

- Razors-and-blades pricing moved from game consoles to printers, where cartridge chips enforce refusal or degradation for third-party or refilled ink, expiry dates, metered ink, and regional locks; to instruments where paid tiers unlock memory; to fridges that disable features unless a new filter is bought on schedule.
- US courts held that the DMCA does not stop reverse engineering for interoperability in cartridge and garage-door cases; each side may hire the best cryptographers and cryptanalysts it can.
- Do not excuse tying on the grounds that a competitive product market will offset high consumable prices: software-driven industries tend toward monopoly, so the offset often never comes. Repair locks on tractors with high dealer charges show why right-to-repair laws may be needed.
- Tying shortens product lives, makes devices fragile, and bricks them when the vendor's server goes away.
- Safety: during the pandemic, authenticated respirator batteries could not be sourced from other makers because the vendor would not release keys. Market-control crypto can endanger lives today, not just sustainability later.
- Current note: The EU now restricts these practices through right-to-repair rules (Directive (EU) 2024/1799) and ecodesign requirements on spare parts and software support; check the jurisdiction before shipping parts-pairing or consumable locks.

## Related

- `../TamperResistance/tamperResistance.md` — smartcard microprobing, secure elements, and why pay-TV moved crypto into silicon.
- `../SecurityPrintingAndSeals/securityPrintingAndSeals.md` — banknote marks, printer tracking dots, and disclosable features held in reserve.
- `../SideChannels/sideChannels.md` — power and timing analysis used for IP forensics and hardware Trojan detection.
- `../ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — spread spectrum and the jamming analogy behind robust watermarks.
- `../MonitoringAndMetering/monitoringAndMetering.md` — accessory control and metering in other industries.
- `../NetworkAttackAndDefence/networkAttackAndDefence.md` — malware packers and polymorphism that mirror obfuscation.
- `../../Fundamentals/Economics/economics.md` — lock-in, platform concentration, and two-part pricing.
- `../../Fundamentals/AccessControl/accessControl.md` — trusted computing, TPMs, enclaves, and signed-code platforms.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — censorship, takedown, and forensics.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — product lifetimes, right to repair, and bricked devices.
