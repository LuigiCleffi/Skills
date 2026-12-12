---
name: security-tamper-resistance
description: "What tamper-resistant hardware (HSMs, smartcards, SIMs, TPMs, secure enclaves, secure elements, secure FPGAs and SoCs) can and cannot protect, and how it has been attacked: shared-control key loading, potting and tamper meshes, memory remanence and cold boot, probing, fault injection, optical and laser attacks, Flash readout, API and software attacks, RNGs and PUFs, attacker classes and FIPS 140 and Common Criteria evaluation, the trusted interface problem, lemons markets, obscurity, stop-loss design, and what such devices are good for, based on Chapter 18 (Tamper Resistance) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when choosing or integrating an HSM, cloud KMS, TPM, secure enclave, secure element or hardware wallet, designing key ceremonies, secure boot, firmware update or device provisioning, relying on a device's secret for anti-cloning or accessory control, or when the user mentions FIPS 140, Common Criteria, PKCS#11, SGX, TrustZone, cold boot, glitching, fault injection, PUF, zeroization, or supply-chain hardware trojans."
---

# Tamper Resistance

Tamper-resistant devices are everywhere: bank chip cards and SIMs, transit cards and pay-TV cards, printer-cartridge and console-accessory chips, TPMs, HSMs in bank data centres, ATMs and terminals, phone secure elements and enclaves, vending and meter-token modules, and chips that stop contract factories overbuilding products. Some are excellent, many are weak, and nearly all can be broken given enough time, money and skill. Treat a tamper-resistant device as a grey box that raises the cost of extracting its secrets, not as a vault, and design so that one broken device does not break the system. The hardware is seldom where the best products fail: their weak points are the software and APIs they expose, the people who load and maintain them, and the untrusted computers that drive them.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Treat tamper-resistant hardware as a grey box that raises extraction cost**, and design so one broken device cannot break the whole system.
- **Give every device its own keys, with revocation and value limits**, so an extracted secret yields one clone, not a fleet.
- **Treat the enabled command set as the real security boundary of an HSM or KMS**, disabling unused operations, forbidding key export, and reviewing sequences of calls.
- **Read exactly what a certificate or vendor guarantee covers**, and prefer hostile penetration testing over secrecy and compliance levels.
- **Keep keys inside the protected device and zeroize them on power-down and suspend**, never leaving them in ordinary memory.
- **Order checks so cutting power or injecting a fault gains nothing**: decrement counters before verifying, and verify critical results before releasing them.
- **Feed hardware entropy through health tests into a standard deterministic generator**, and generate keys on the chip so personalization systems never see them.
- **Show the user what they approve on a trusted display or out-of-band channel**, and sign firmware with rollback protection and a recovery path.

### Red flags

- Treating a certification level or vendor claim as proof that keys cannot be extracted; not checking whether the certificate covers hardware, firmware, or the API you use.
- A universal secret shared by every device in the field, so one extraction enables mass cloning.
- HSM or KMS policies that allow key export, weak key wrapping, combining key components by XOR, or broad unauthenticated command access from the host.
- Disk or file encryption whose key sits in ordinary RAM without zeroization on suspend or power-down.
- Security decisions (PIN retry, value decrement) made after the risky operation instead of before.
- RSA or signature computations returned without verification; detailed error messages from crypto operations.
- Proprietary, untested hardware RNG used directly without health tests or a DRBG.
- Firmware update paths without signature checks, rollback protection or recovery from a corrupt image.
- A signing device trusted to show users what they sign through the host PC's screen.
- Keys generated or injected during personalization on systems you do not control and have not audited.
- Relying on SMS or SIM possession for high-value authentication.
- Security through secret chip or protocol design with no hostile testing.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| What the hardware must protect, against which attacker class, and what one break costs | Per-device keys, revocation and value limits so a single extraction does not scale | Threat review that the blast radius of one extracted device is bounded |
| HSM or KMS command set and access | Minimal enabled operations, non-exportable keys, authenticated callers, logged use | API review of call sequences (key-component combining, wrapping, translation) for key or PIN leakage |
| Key ceremonies and shared control | Split key components or threshold schemes, separate custodians, documented re-key after maintenance | Audit that custodians never hold more than one share and that ceremonies are followed |
| Where keys live at runtime | Keys inside the enclave or HSM; zeroization on power-down and suspend | Tests for key material in memory dumps; cold-boot considerations for laptops |
| Fault and side-channel resistance for on-device crypto | Constant-time code, result verification, counters decremented before checks | Fault-injection and power or timing tests by a hostile lab |
| Randomness source | Hardware entropy feeding a standard DRBG, with health tests | Statistical and failure-mode tests; review of the entropy combination |
| Firmware and bitstream update | Signed images, anti-rollback counters, dual-bank or recovery path | Tests with corrupt, old and random images |
| Trusted display for approvals | Device-side display or out-of-band confirmation of transaction details | Test that host malware cannot change what the user approves |
| Provisioning and supply chain | On-chip key generation with certified public keys; credentials issued per shipped unit | Reconciliation of credentials issued against units shipped; supplier audit |

## Why tamper resistance matters

- A computer that cannot resist physical tampering can simply be reprogrammed. Data centres rely on barriers and alarms; an ATM is a PC in a safe.
- Integrity and availability can sometimes be achieved without tamper resistance by replicating computation and voting, as consensus protocols and blockchains do; threshold schemes can protect key confidentiality. Tamper-resistant hardware adds confidentiality of data and processing, and enclaves promise computing on protected data in the cloud.
- Attackers include pay-TV pirates, aftermarket cartridge makers (acting lawfully), reverse-engineering labs working for patent lawyers, academics, and grey-area hobbyists such as phone unlockers. Markets where the customer is the opponent drove most attack and defence innovation.

## History

- Tamper response is old: weighted codebooks, lead-lined dispatch boxes, water-soluble inks, flammable one-time pads, self-destruct charges, and cipher machines that erased settings when opened.
- After a spy ring sold naval key material for two decades, the goal became reducing the street value of key material to zero, through devices from which keys cannot be extracted (tamper resistant) or from which extraction is obvious (tamper evident). Keys moved from tattle-tale containers to fill guns to smartcards and key-shaped tokens; governments used key supply to restrict networks to accredited equipment.

## Hardware security modules

- HSMs began as black boxes for managing bank PINs, because general-purpose operating systems could not protect PINs from bank insiders. They are small computers in a strong enclosure with crypto hardware and key memory that is zeroized when the case opens.
- The IBM 4758 was the first commercial module certified to FIPS 140-1 level 4; its successors changed little apart from fixing found bugs.

### Successive attacks and defences

- Steal the keys. Early master keys sat on PROMs or paper that could be pocketed or copied. The fix was shared control with key components in separate safes, but shared control is a usability hazard: managers hand both components to the engineer, a dishonest engineer had keys typed into a logging laptop, and paper ATM master keys turned up in a branch correspondence file.
- Cut the case. Photocells and tilt switches followed, but the dangerous opponent is the maintenance engineer, who can disable sensors on one visit and extract keys on the next. Better products separated serviceable parts (batteries) from a core potted in hard opaque epoxy, so cutting or drilling leaves evidence. Expecting a low-paid guard to supervise a specialist engineer is unrealistic.
- Scrape and probe. With unsupervised time, an attacker can scrape potting and probe a chip; observing any single bit-plane of a computation reveals RSA, DES or AES keys. So high-end devices added tamper-sensing barriers: fine wire wound in epoxy (beaten by slow erosion and shunting, and in recent work by acid etching and masking on a live device), then printed conductive membranes, then overlapping conductive patterns in a urethane sheet potted in chemically similar material so the conductors are hard even to find.
- Memory remanence. Keys held for years in the same SRAM burned in, and about 90% of bits reappeared at power-up. Flash retains data after several erasures, so wear-levelling controllers enter your trusted computing base; radiation can also imprint RAM.
- Freezing. Below about minus 20 degrees C SRAM keeps data for seconds, minutes in liquid nitrogen. The cold boot attack applies this to DRAM in PCs and phones: chill, reboot into a tiny OS, read keys. Disk encryption fails unless keys are zeroized on power-down, and a TPM that only rate-limits password guesses before copying the master key into main memory does not help. Know exactly what guarantee your crypto chip gives.
- Remanence varies unpredictably between batches and has grown as features shrank, so a component property its maker does not care about cannot be relied on.
- Alarm trade-offs: false alarms versus missed alarms. Temperature is the worst: a module that self-destructs when frozen cannot be shipped by air, and modules bought second-hand arrive dead. Military kit must survive minus 55 to plus 155 degrees C and some uses precisely sized thermite to destroy memory.
- Emanations: shielding and power filtering inside the tamper membrane stop electromagnetic leakage (see side channels).
- Logical attacks are what actually worked on high-end modules: an HSM key token accepted an unauthenticated verification key that allowed export of live keys; a buffer overflow found by fuzzing a vendor's emulator gave persistent arbitrary firmware on a real HSM. The 4758 hardware and its formally verified OS were never broken, but the banking API most customers ran leaked PINs and keys through sequences of legitimate commands, a legacy of backward compatibility made worse whenever card schemes mandated new operations.
- The classic API attack (from the 1st edition): a module that combined key components by XOR would accept the same encrypted component twice, yielding a known all-zero key under which any other key could then be exported. Two unprivileged commands defeated all the physical protection.
- Some HSMs now split a clean internal API from an industry-standard external one, but the layer between must anticipate API attacks. Many banks buy high-grade HSMs for compliance and then shield them with other access controls, even special firewalls.
- Transfer: when you integrate an HSM or cloud KMS, the security boundary is the command set you enable. Disable unused operations, forbid key export and weak wrapping, restrict who can call it, and review sequences of calls, not just single calls.

## Evaluation

- IBM's attacker classes: clever outsiders (bright, limited knowledge and equipment, exploit existing weaknesses), knowledgeable insiders (specialist skills, sophisticated tools, access to much of the system), and funded organizations (teams of specialists with great resources, possibly using insiders). Typical microcontrollers stop the first, mid-range modules the second, top modules aim at the third. The classes have blurred: outsiders rent top-end equipment, and funded attackers now include competitors and university labs.
- FIPS 140-1 and 140-2 had four levels with a huge gap between 3 and 4 (IBM's original proposal had six); many good commercial products aimed at the gap ("level 3.5"), keeping outsiders out and making insiders' and funded attackers' lives hard. Level 3 devices were often easy for experts.
- Criticisms of FIPS: it ignored non-invasive attacks such as buffer overflows and API attacks, tied roles to people rather than components, missed some side channels, targeted outdated technology, included a backdoored random number generator, and changed through guidance notes rather than revisions. FIPS 140-3 (2019) now references ISO 19790 and ISO 24759.
- Transfer: read what a certificate covers. A level 4 certificate covered hardware, not the software that was broken; a smartcard with a very high Common Criteria rating covered only its OS, on a chip easy to probe.

## Smartcards and other security chips

- Billions of single-chip modules (cards, key-shaped tokens, TPMs, SIMs, pay-TV and accessory chips) hold nonvolatile memory, a CPU, I/O and readout protection. Pay-TV cards with a universal shared key are the juiciest targets, since one break yields mass clones; breaking a bank card loots only one account.

### History and architecture

- Smartcards were developed in France, scaled first as GSM SIMs and satellite TV cards, then as bank cards and the EMV standard (Europe from 2003, the US from about 2015). TPMs are smartcard chips with a bus interface to verify boot software; contactless cards add an antenna; car keys add a battery.
- Personalizing a cheap mass-produced device with a cheap card (SIM, set-top box card, meter card) lets the expensive device be generic and the card be replaced quickly after a break.
- A typical chip: a die of at most about 25 square millimetres, an 8-bit or 32-bit CPU, often a modular-multiplication engine and hardware RNG, ROM or Flash for code, Flash or EEPROM for keys, PIN retry counters and value counters, RAM for working data, and only power, reset, clock and serial I/O. Software ranges from ISO 7816 commands (APDUs) to Multos and JavaCard, which anyone, pirates included, can program. Thin overlay cards programmed in JavaCard can sit on top of another card and act as a middleperson.

### Security evolution: attacks and countermeasures

- Early vendors claimed security from expensive manufacturing equipment and obscurity; customers would not pay for real security until about 1995, and SIMs faced no motivated attacker. Pay-TV changed that: regional rights created a black market, popular programmes were suddenly encrypted, and some countries had no law against selling pirate cards. The first big cloned-card fraud followed within a year, a fuel-rebate card scheme worth about $30m.
- Protocol attacks came first: a device between card and decoder discarded cancellation messages so service continued after the subscription lapsed; the same trick hit phone cards.
- Programming voltage: taping over the card's external programming-voltage contact froze EEPROM so value counters never decremented. Generating the voltage internally helps, but a laser can destroy the generator. Defensive coding matters: decrement the PIN retry counter first, verify the PIN, then restore the counter on success, so cutting power mid-check gains nothing.
- Clock and memory: low-cost electron microscopes read voltages if the clock was slowed; RAM not zeroized after reset leaked data; repeated reset-and-clock single-stepped programs. Defences were clock-frequency detectors (with false alarms from cheap readers) and eventually internal clocks.
- Physical probing: fuming nitric acid removes the epoxy; second-hand probing stations with micromanipulators and lasers land needles on the bus. One bus line during AES or RSA can yield the key. Pay-TV responded with dormant keys and algorithms activated over the air when pirate cards appeared.
- Memory linearization: damage the instruction decoder (a grounded needle, a laser on the right bus line) so jumps fail and the CPU walks through all memory, which can then be read off the bus, or even made to execute chosen instructions, a precursor of return-oriented programming. Watchdog timers counter it.
- Fault injection in general: power transients, lasers and probes target test circuits (re-enabling a factory readout routine by bridging its blown fuse or flipping a Flash bit, or finding its password) and fragile algorithms. One faulty RSA signature, or a CPU multiplier wrong in one bit for one input pair, factors the key. Verify critical results before releasing them and consider what error messages reveal.
- Hardware crypto: a separate crypto chip that handed decrypted keys to the CPU was beaten by tapping the wire between them; integrated crypto needed delayering, micrographs and circuit reconstruction. Commercial reverse-engineering labs, working for patent litigants or legal compatibility, were hired by pirates, often in permissive jurisdictions.
- Protective meshes: serpentine sensor lines in the top metal layer, checked at power-up, wipe keys if broken. Focused ion beam workstations, rentable for about a hundred dollars an hour, mill through the mesh, deposit insulator and conductor, and build probe pads; hard coatings slow them.
- Power and timing analysis (1998): measuring current draw or operation timing extracted keys from every smartcard then on the market and stalled the industry for two years. Attacks were classed as invasive (probing), non-invasive local (power analysis) and non-invasive remote (timing).
- Optical attacks: a camera flash through a microscope and then a laser induce precise faults (for example flipping the protection flip-flop), and scanning a laser while watching power consumption reads which transistors are on, reading RAM. This semi-invasive class removes packaging but not passivation.
- As chips shrank and adopted many metal layers and randomized glue logic, front-side attacks became hard; the memory and the rear side became the windows. Infrared lasers through thinned silicon perform optical fault induction, now a standard test, effective down to 28nm with immersion lenses; most cards are 65 to 90nm. Lasers combined with power analysis localize signals.
- Flash bumping forces bus lines during secure verify-only Flash operations, by analogy with lock bumping.
- Passive voltage contrast electron microscopy (2016) reads the entire Flash or EEPROM of a security chip with a handful of bit errors. Whole-chip reverse engineering is sold at cents per gate, so a full simulator of a 100,000-gate card costs tens of thousands of dollars, after which each clone costs only a memory extraction, and the simulator supports planning side-channel, FIB and fuzzing attacks.
- Ordinary software bugs persist: overflow attacks on cards, and malicious SMS messages used by state attackers to plant tracking malware in SIM cards.

### Random number generators and PUFs

- Weak RNGs cause repeated catastrophes: predictable nonces enable replay, and weak per-signature randomness leaks long-term ECDSA keys. Algorithmic generators repeat output if counters reset; a standardized generator contained an apparent agency trapdoor, and a vendor was reportedly paid to make it the default.
- Hardware RNGs digitize jitter or metastability, are hard to test, and are disturbed by temperature, voltage and radiation. Run output through health tests, mix several sources (required at high certification levels) without over-clever combining, and prefer conservative designs that feed a hardware source into a software DRBG. Proprietary RNG designs are hard to audit for backdoors.
- Personalization (loading keys and serials) is another attack point: an intelligence agency reportedly stole millions of SIM keys from a card maker's personalization systems. Keys generated inside the chip, with only the public key exported and certified, avoid this but need an on-chip RNG and time.
- Physical unclonable functions derive identity from manufacturing variation: randomized fibre in banknote paper, metal fibres in packaging, ring oscillators, SRAM power-up states. Weak PUFs give a stable key, with error correction, to encrypt memory or seed a DRBG; they force an attacker to probe or fault the key rather than read it from Flash. Strong PUFs (challenge-response) are a research goal; arbiter PUFs have been modelled by machine learning and weakened by laser faults guided by optical emission. Something must read the PUF (bootloader, monitor), often left open for personalization and repair; stored challenge-response tables are as stealable as keys; and process improvements that reduce variation can silently weaken the PUF.

### Larger chips

- The Clipper escrow chip hid a classified cipher and attached a law-enforcement field protected by a 16-bit MAC; the tamper resistance held but the short MAC let users forge a useless field by trial. Protocols fail before hardware.
- Antifuse memory (bits set by melting links between metal layers) was marketed as nearly impossible to reverse. Attacks: find and repair the single fuse that disabled bitstream readback (works for Flash and EEPROM FPGAs too); delayer and stain to see fuses (destructive, so unattractive for per-device keys such as a phone's fused AES key or a spot-breakdown PUF); or side channels, since large-chip makers often skipped patented power-analysis defences.
- Secure FPGAs protect designs in outsourced manufacturing. Keep bitstream keys in nonvolatile memory or fuses, and design upgrades carefully: a Flash FPGA with room for one bitstream can be bricked by a corrupt second read; allowing rollback lets customers replay old images; loading random encrypted data can short circuits. Use a secure loader, or enough memory for old and new images.
- Systems-on-chip with authentication logic enforce accessory control (console memory cards, printer cartridges), and price discrimination by unlocking features in software, as when a car maker temporarily unlocked extra battery range during a hurricane. A simple but randomized challenge-response protocol took aftermarket firms years and millions to defeat; in a large chip the logic hides among billions of transistors.
- Attack paths on such chips: read memory directly (an insulin pump's keys were extracted so patients could run their own control software); exploit computation on encrypted data (cipher instruction search fed guessed opcodes into an encrypted bus until an output instruction revealed the encryption, then dumped memory; a similar active attack hit an automotive SoC); NAND mirroring on a locked phone (desolder Flash, copy it, guess PINs until throttled, restore, repeat) despite a fused per-device key; and optical emission analysis, where a hobby astronomy photon counter plus raised supply voltage read AES round keys off the bus of an FPGA designed to resist every attack known when it was built. Emission imaging now guides laser faults and FIB probe placement.
- The law-enforcement demand to unlock a shooter's phone was resolved by a forensics firm, and a later boot-ROM bug showed how unfixable ROM flaws open whole device generations.

### The state of the art

- In 2001 no smartcard resisted a skilled, determined attacker; by 2008 a good design could cost a year and over a million dollars with no certainty of success. Now chip feature sizes have stalled near 100nm while test equipment keeps advancing, more chips need some tamper resistance for secure boot, reverse-engineering labs and tool vendors multiply, and cloning costs are expected to fall toward the low thousands.
- Security chips are a lemons market: buyers chase compliance, cannot tell level 3 from level 4, and are confused by changing standards.
- HSMs are moving into a few cloud providers, who may replace them with cheaper crypto chips behind data-centre security.
- Volume cards (SIM, EMV) need only moderate protection because a break exposes one account; pay-TV cut piracy from over 5% of revenue to negligible through better cards plus legal action, and gadget makers now lock products to cloud services instead of relying on tamper-proof hardware.
- Expect grey-box components whose keys can be extracted with effort. Accessory control (cartridges, vehicles, medical devices) will be the toughest battlefield, but if one side goes online occasionally, the real question becomes how to stop attacks scaling.
- Defence in depth (from the 2nd edition): pay-TV combined custom processors, hardware crypto, dynamic logic and proprietary algorithms to deny shortcut attacks and force full reverse engineering. If that costs a pirate a year and a million dollars and you can refresh cards quickly, you keep him permanently behind. This is a rare case where secret designs help, and only alongside legal enforcement.
- Stop loss (from the 1st and 2nd editions): a universal master secret in every card means one break forces replacement of the whole base; per-card keys let clones be revoked. Where each card guards one account and floor limits, online checks and hot lists cap losses, cheap cards are rational, and tamper evidence (honour disputes only for undamaged cards) can suffice, allowing for the roughly one percent of cards that fail innocently each year.

## The residual risk

### The trusted interface problem

- No HSM or card has a trustworthy user interface of its own; the PC that drives it decides what is signed. A device that signs whatever the malware-infected host sends buys little and may worsen your position.
- Qualified electronic signature devices shift liability onto the keyholder for any signature their key verifies, so no sensible person uses one unless forced; researchers then forged signed PDFs that passed validation in most viewers and online services.
- Hardware wallets without a trusted display fall to malware; those with a secure element plus a less trusted display microcontroller fell to an evil-maid reflash, since the secure element cannot tell whether the display code is genuine.
- Where no user authentication is needed (value counters in meter-token vending machines, postal meters, cartridges, prepaid cards), tamper resistance can work well.
- Current note: phone secure enclaves link directly to the fingerprint sensor but depend on the main processor for most other input and display; for high-value approval prefer a device with its own trusted display, or an out-of-band confirmation that shows the transaction details.

### Conflicts

- When parts of a system belong to different parties (card issuer, terminal owner, customer), analyse every way each can attack the others: cloned cards, bogus terminals, crooked merchants, cheating banks.
- Rights management and accessory control make customers the enemy; owners have the motive, sometimes the legal right, and occasionally (against lifetime-limiting chips) a moral case to break them.

### The lemons market, risk dumping and evaluation games

- High-assurance products are few; low-level evaluations are easy and vendors shop for lenient labs, so buyers default to the cheapest level 3 or EAL4 product.
- Certificates cover less than they appear to (hardware only, or OS only). HSMs use FIPS, cards use Common Criteria with fights over which protection profile applies.
- Many firms use secure hardware to dump risk rather than reduce it, telling customers that use of their chip and PIN proves the transaction was theirs, and the main buyers of evaluated products want due diligence more than protection.

### Security by obscurity

- Card toolkits need non-disclosure agreements, protection profiles demand secret masks and vetted staff, and export rules encouraged obscurity, raising suspicions of deliberate weaknesses (one tested card always generated the same key pair; many products had weak RNGs).
- Openly documented designs (IBM's crypto architecture, SGX, TrustZone) attracted published API, side-channel and code-reuse attacks that were disclosed responsibly and improved the products.
- Almost no real attacks on cards used inside information; they started with probing or side channels on retail cards. Push for hostile penetration testing, not air-gap theatre.

### Changing environments

- Leverage of others' infrastructure breaks assumptions: the SIM card became a bank authentication token, and once the phone was also the banking device the two channels shrank to one, making SIM swap fraud mainstream. In most countries carriers bear no liability to banks; where regulators made carriers share liability and check fingerprints before issuing SIMs, SIM swap fraud stayed rare.
- Copying electronic passports undermines bail conditions that relied on surrendering a unique passport (from the 2nd edition).
- Current note: treat SMS one-time codes as weak because of SIM swap; prefer passkeys (WebAuthn and FIDO2) or authenticator apps.

## So what should one protect?

Tamper-resistant chips add value when a security property must hold independently of the surrounding environment. Use them to:

- Tie processing to one physical token, so a card can be resold but not copied, and accessories work only if genuine.
- Maintain value counters so a stolen device vends only limited value (postal meters, cartridges that declare themselves empty).
- Reduce reliance on human operators, reducing the street value of key material to zero and transferring trust from people to things, as in ATM networks and crypto ignition keys.
- Anchor a hardware root of trust for secure boot so malware cannot persist; this needs resistance to capable software attackers more than to labs.
- Control overproduction by contract factories (the third-shift problem), by putting part of the design in a hard-to-reverse FPGA or, increasingly, by issuing one cloud credential per shipped unit.
- Fight counterfeit electronic parts and supply-chain attacks, including hardware trojans inserted by foreign fabs (for example a kill switch on specific multiplier inputs), detected for instance by comparing side channels of a target chip against a golden reference made in a trusted fab.

Tamper-resistant devices are usually a component, not a solution. Work out which bad things you need to stop; otherwise you pay for cards and modules that add little, sometimes because an industry lobbied them into mandates.

## Related

- `../SideChannels/sideChannels.md` — power, timing, electromagnetic and optical attacks in depth.
- `../AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — API attacks on HSMs and enclave security.
- `../NuclearCommandAndControl/nuclearCommandAndControl.md` — where tamper response and zeroization originated.
- `../SecurityPrintingAndSeals/securityPrintingAndSeals.md` — tamper evidence, seals and unique substrates.
- `../BankingAndBookkeeping/bankingAndBookkeeping.md` — EMV, ATM key management and liability shifts.
- `../MonitoringAndMetering/monitoringAndMetering.md` — prepayment meters and postal meters as value counters.
- `../CopyrightAndDRM/copyrightAndDRM.md` — pay-TV smartcards and accessory control.
- `../Phones/phones.md` — SIM cards and SIM swap fraud.
- `../../Fundamentals/Cryptography/cryptography.md` — fault attacks on RSA and randomness requirements.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — evaluation schemes and their incentives.
