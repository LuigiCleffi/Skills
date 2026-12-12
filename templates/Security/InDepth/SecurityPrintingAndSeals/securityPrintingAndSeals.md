---
name: security-security-printing-and-seals
description: "How physical credentials, documents, packaging and seals resist forgery, alteration and tampering, and why most fail: primary, secondary and tertiary inspection, printing and substrate techniques, the Titanic effect, usability-led feature design, alteration versus counterfeiting, glue and substrate weaknesses, PIN mailers, systemic vulnerabilities (enemy-applied seals, gundecking, random failure, materials control, protecting the wrong part, inspection cost), online serial verification, and whole-life-cycle seal evaluation, based on Chapter 16 (Security Printing and Seals) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st edition. Use when a design relies on tamper-evident packaging, trusted distribution of devices, printed or photographed IDs, QR or barcode credentials, product authentication and anti-counterfeiting serials, printed vouchers or tickets, evidence bags, or when the user mentions seals, holograms, watermarks, counterfeit goods, supply-chain tampering, gray market, check fraud, or document verification."
---

# Security Printing and Seals

Many digital systems quietly depend on a physical layer: a sealed box proving a device was not tampered with in transit, a meter seal, a printed ID checked at a door, a label proving a product is genuine. Treat that layer as part of the system and evaluate it as harshly as the cryptography, because a defeated seal defeats the system however good the keys are. Most printing and sealing products are easy to beat; their real weakness is rarely the hologram or the glue but the people who apply, inspect and supply them. Aim for tamper evidence rather than tamper proofing, design features for the inspector who will actually look, and assess every seal over its whole life from manufacture to disposal.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Evaluate the physical layer as harshly as the cryptography**, aiming for tamper evidence rather than tamper proofing, since a defeated seal defeats the system whatever the keys.
- **Name who inspects each credential or seal**, at which inspection level, with what tools and incentive, and design features that inspector will actually notice and understand.
- **Layer several unrelated features** so defeating one leaves another of a different kind, and expect any single feature to be copied within years.
- **Sign every field of a printed credential** that confers value or identity, verify signature and fields together, and prefer an online check of a signed serial.
- **Control and account for blanks**: seals, label stock, signing keys, and provisioning credentials must be inventoried so issued, used, and destroyed counts reconcile.
- **Make inspection steps produce evidence only a real inspection yields**, such as a live code or signed device reading, and spot-check those who apply seals.
- **Pick one authoritative representation** when value is encoded twice, and verify against it at authorisation and settlement alike.
- **Assume device-side verification rules and keys will leak**, plan their rotation, and measure false-alarm rates independently before using tamper evidence in disputes.

### Red flags

- A security argument that rests on a single printed or holographic feature, or on a feature the vendor calls unforgeable.
- Verification that in practice is done by unmotivated or untrained people, or by end users who rarely see genuine items.
- A seal or credential applied by a party with an interest in defeating it, with no independent check.
- Blank seals, label stock, signing material or provisioning credentials obtainable by outsiders or unaccounted for.
- Inspection steps recorded by a checkbox rather than by evidence only a real inspection produces.
- Printed QR codes, tickets or IDs whose fields are not signed, or whose signature is checked without checking the fields against the authority.
- Two representations of the same value, with authorization against one and settlement or display against the other.
- Client-side or device-side verification rules treated as secret.
- Tamper-evidence claims made in legal or contractual contexts without measured false-alarm rates or independent testing.
- Controls kept for compliance that prevent no identifiable attack.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Who verifies each physical or printed credential, at which inspection level, with what tool | Verification flow suited to that inspector, preferably an online check of a signed serial | Usability test with real inspectors; false accept and false reject rates measured |
| Which fields of a printed or displayed credential are bound by signature | Signed payload covering every field that confers value or identity; verifier checks issuer and revocation | Tests that altering any field fails, and that a copied genuine code is detected where duplication matters |
| Tamper evidence for devices in shipment or field (trusted distribution) | Sealed packaging plus a device-side check (attestation, first-boot verification) | Red-team tamper and repackaging attempt; check that verification evidence cannot be faked by a careless or bribed inspector |
| Control of blanks and provisioning material | Inventory, serials and accounting for seals, label stock and keys | Audit that issued, used and destroyed counts reconcile |
| Authoritative source when value has two representations | One source of truth checked at authorization and settlement | Tests that a mismatch between representations is rejected |
| Evidential use of tamper or audit records | Logging of failures and their innocent causes | Independent review of failure rates before claims are made in disputes |

## Where seals and printing enter computer systems

- Trusted distribution: most security products can be defeated by someone who reaches them before installation. Tamper-evident packaging assures the user the product is as it left the factory.
- Monitoring systems such as utility meters and tachographs use seals to stop users tampering with inputs.
- Contactless entry cards can be cloned, so look at a visitor's printed ID as well as reading its chip before letting them into a data centre. Electronic IDs still benefit from security printing.
- For credentials, tamper evidence is a more realistic goal than tamper resistance: someone who extracts the keys from a card should not be able to reassemble something that passes close inspection.
- Digital and physical have converged: banknotes carry marks that stop compliant scanners and printers from copying them and that vending machines can detect, and colour printers embed forensic tracking dots encoding serial number, date and time.
- Current note: printers' tracking dots have been used to identify leakers; treat printed output from your organization as traceable, and remember printed QR codes and barcodes are trivially copied unless they carry a signature bound to something the verifier checks online.

## History and why packaging matters

- Seals authenticated goods and documents for millennia, from clay envelopes around tallies to wax seals and signet rings, and remain the main document authenticator in China, Japan and Korea; corporate and notary seals and the EU's demand for qualified electronic signatures are their descendants.
- The shift to branded, packaged goods created the risk of malicious tampering; a wave of product poisoning incidents in the US pushed manufacturers to tamper-evident packaging. Software vendors leaned on packaging to fight counterfeits, as did makers of perfume, cigarettes, aircraft spares and drugs.
- A typical seal is security printing on a substrate, attached by glue or string. If the printing can be forged, no attachment helps, so start with printing.

## Security printing

- Forgers and printers have coevolved for two centuries: photography helped attackers, colour printing and steel engraving the defenders, colour copiers and scanners the attackers again, holograms and optically variable devices the defenders. Governments have forged each other's passports and currency.
- Beware the Titanic effect, over-trusting the newest feature. A gang forged tens of millions of pounds of banknotes by hot-stamping a metal strip on the surface and overprinting white bars, imitating a window thread believed hard to copy.

### Threat model and the three levels of inspection

- Opponents range from states, through criminal gangs and dishonest distributors, to amateurs with home printers. Since the late 1990s amateurs have produced most detected US forgeries: they are numerous, small-scale, slow to be noticed, rarely have records, and pass notes where scrutiny is weak.
- Primary inspection is by an untrained person, often unmotivated or even motivated not to notice (someone who suspects a note may just pass it on).
- Secondary inspection is by a competent, motivated person in the field with limited, cheap equipment (UV lamp, reagent pen), which serious forgers fully understand.
- Tertiary inspection is in the issuer's laboratory with experts and heavy equipment.
- Rule of thumb: passing primary inspection is easy, passing a well-designed tertiary inspection is near impossible, so secondary inspection is the battleground, with cost and bulk of equipment the main limit. Banknotes now also target primary inspection, where skill and above all motivation are the limits.
- Transfer: for any verification step in your system, name who inspects, at which level, with what tools and what incentive. A check performed by an unmotivated clerk or end user is a primary inspection, whatever the spec says.

### Techniques

- Traditional processes: intaglio (raised, sharp ink), letterpress for serial numbers in mixed sizes and inks, simultaneous front-and-back presses giving see-through register and rainbow colour gradients, rubber stamps and embossing or laser engraving to bind photos, laminates, watermarks and fluorescent threads in the paper.
- Modern features: polymer notes with clear windows, colour-shifting inks, magnetic, photochromic and thermochromic inks, microprinting and UV, infrared or magnetic printing, foils, holograms and computer-generated kinegrams, screen traps and alias bands that interfere with scanner dot pitch, digital marks that make compliant copiers refuse, and unique stock such as paper with random fibres whose pattern is signed and printed as a barcode.
- No single feature proves genuineness. Tactile features wear off, so forgers crumple and dirty their notes; watermarks are imitated with faint grey print, though they still stop amateurs; holograms are copied mechanically or originated afresh. A hologram that a major security printer could not reproduce from genuine plates was on sale as a flea-market boast within seven years, and over a hundred forgers could produce passable copies.
- New polymer notes billed as unforgeable had circulating forgeries within two years, including fakes of a denomination not yet issued.
- Attacker progress can come from unrelated industries: equipment for originating kinegram masters became cheap and rentable once metallurgy labs adopted it (from the 1st edition).
- Use several unrelated defences so the defeat of one leaves another of a completely different kind.

### Design for the inspector (security usability)

- Designers long optimized for secondary and tertiary inspection, the technology focus, and neglected how ordinary users subconsciously accept a note, the business focus.
- Make security features carry a message relevant to the object (print the denomination in colour-shifting ink), obviously belong where they are, have effects that are obvious, distinct and intelligible, not resemble existing things that could be imitated, and be standardized. Banknote design is one of the few fields that has studied security usability seriously.
- Passports and other documents also depend on local politics and social norms.
- Banknote features are released in stages: some unadvertised, some revealed to bank staff, all eventually learned by forgers, at which point the note is replaced. Automated checking speeds this up: someone who steals a vending machine and reads its software learns every check at once, and after the first time can extract each update within days. Transfer: client-side verification logic, embedded keys and detection rules are disclosed to anyone who owns a device; assume a full and sudden compromise and plan rotation.
- Anti-counterfeiting for products follows a lab-then-field model: labs find a distinguishing defect and issue field kits. Costly, bulky or vendor-specific kits are not used, so microscopic serials on shrink-wrap fail when the reader costs too much. More features mean more robust checks but costlier readers. Research on chemical, protein or DNA markers aims at one reader for many products (from the 1st edition).

### Alteration beats copying

- For cheques and many documents, altering a genuine item is easier than forging one. Fraudsters obtain genuine cheques by paying a deposit in cash and cancelling, then raise the amount with household solvents. Solvent-sensitive background inks help but toner removal, correction ribbon and even supplying victims with pens of easily removed ink defeat them.
- Cheque volume makes scrutiny impossible except for large amounts; seal-stamp signatures in East Asia allow cheap automatic checks, but automated handwritten-signature verification is not accurate enough. Moving payments to bank transfer largely removed cheque fraud.
- Most fake travel documents are altered genuine ones (changed names, swapped photos, added or removed pages), which drove the move to chip passports and chip-bearing or database-backed visas.
- Bind printed data with a machine-readable signature: postal meter indicia carry a signed 2-D barcode with amount, sender and recipient codes, meter serial and date. Copying remains possible, but it stops the fraud that mattered, mass injection of unpaid mail by bribed staff (from the 1st edition).
- Transfer: sign the content fields of any printed or displayed credential (signed QR codes, verifiable credentials), and check the signature and the fields together, so altering a field is detected even when the template is genuine.

## Packaging and seals

- A seal is a tamper-indicating device meant to leave unambiguous, non-erasable evidence of entry. Most attach a printed tag to the object; others range from plastic straps that cannot be loosened without cutting to fibre loops monitored by a laser for stretching.

### Substrate properties

- Random variation in the substrate gives each item a unique fingerprint: random fibres in paper, a fixed high-coercivity magnetic pattern in a card stripe that ordinary readers cannot disturb, a pattern eroded by a small charge on a gun barrel and read by laser speckle, or the natural surface of paper measured by speckle robustly enough to survive creasing, wetting and scorching. The obstacle is justifying expensive readers at both ends.
- Transfer: this is the physical analogue of a physically unclonable function; it works when you can afford enrolment and a reader at every verification point.

### The problems of glue

- Industrial tamper evidence uses glue stronger than the substrate so removal tears the seal (foil under caps, blister packs), or pop-up buttons and break-off lids.
- Most seals yield to hand tools and patience: self-seal envelopes can be slit along the glue with a knife, after softening with heat or embrittling with cold, or opened at the other end; any crumpling passes primary and likely secondary inspection because postal handling crumples envelopes anyway.
- Motorway toll stickers designed to tear on removal are defeated by dusting the glue before applying them, which is now an offence. When a control can be defeated cheaply, law ends up doing the work.

### PIN mailers

- Pull-tab PIN mailers were meant to make reading the PIN without visible evidence impossible. Researchers read them by glancing light, by image filtering to separate toner from the background pattern, by ironing onto a blank sheet, and by solvent transfer; banks then issued test standards, yet readable mailers persisted.
- The control addresses almost no real threat: a thief who steals mail takes card and PIN together, and a bank would disown its own mailer in a dispute anyway. It survives through compliance inertia in scheme rules, audits and insurance written for older technology. Ask what attack a control prevents before keeping it.

## Systemic vulnerabilities

- A swimming-pool wristband shows most failure modes at once: boxes of genuine bands can be bought cheaply online, a band can be eased off and reused with damage indistinguishable from careless application, the backing can be left on and the band pinned, forgeries are cheap, and inspection is infeasible. It is still fit for purpose because almost nobody has a motive to cheat, and it is harder to beat than many industrial seals. Judge a seal by the motive and the consequences, not only by its strength.

### Peculiarities of the threat model

- The opponent varies: disloyal soldiers or enemy special forces, a host government diverting material from a monitored reactor, election officials with voting machines.
- The hardest case is when the enemy applies the seal. Contract manufacturers overproducing goods are the largest source of counterfeits by value, since they have the real process, materials and gray-market outlets; detecting and proving it is hard.
- Countermeasures for high-value goods: source packaging parts from several suppliers kept secret from the assembler, embed serials (laser-engraved glass, UV ink), and let field agents verify serials online or check a signature linking all serials offline.
- Seals alone cannot stop a brand owner who mislabels his own goods; a government-regulated serial seal on each bottle supports inspection and audit rather than proving fraud. Design seals together with the controls around them.
- Inspection is easily gamed: a distributor ships gray-market stock out fast so inspectors only see genuine goods, and cabin crew sell counterfeit goods in flight while warehouse stocks are genuine. Use sample purchases from the real channel, and design seals so such samples can be checked.

### Anti-gundecking measures

- Seal application depends on low-level staff. A mechanic can be bribed to wrap a meter or speed-limiter seal wire the wrong way so it slackens rather than breaks; that is far easier than forging sealing tongs.
- Appliers are also careless: airport tape seals often miss the fastener, peel off, or cover one compartment of several.
- Gundecking means claiming to have done an inspection one skipped. To prove inspectors visited each container, put a small processor in each seal generating a fresh cryptographic code every minute or so, have inspectors record the codes, and erase the key on tamper. A missing or wrong code flags the container or the inspector. These are anti-evidence seals: they hold proof of non-tampering and destroy it on tampering, leaving nothing to forge.
- When many appliers are careless, a bribed one's defect proves nothing about dishonesty. Carelessness gives corruption cover.
- Transfer: make verification steps produce evidence only a real inspection yields (a live code, a nonce read from the device, a signed reading), not a tick box.

### The effect of random failure

- Seals also break innocently, such as speed-limiter seals during steam cleaning, so a broken seal alone will not convict a driver, and drivers know it. A spy can reseal an envelope with a customs or damaged-in-transit sticker.
- If the goal is stopping mass forgery, occasional breakage is tolerable; if it is supporting prosecution, spontaneous failure is serious and overclaiming robustness risks miscarriages of justice. Curfew-tag vendors made strong tamper claims but refused to give samples to the defence; cases collapsed and the firms later paid large fines for billing for tagging people who were dead or in prison.
- Transfer: if your tamper or audit evidence may end up in court, measure its false-alarm rate, let independent experts test it, and never claim more than you can show.

### Materials control

- Sealing materials are often uncontrolled. Corporate seal embossers could be ordered from several makers with a letter that looked like it came from a law firm, with no checks.
- Blister packs, holograms and colour-shifting inks used by drug makers are cheap and openly sold. Courier tamper-evident envelopes available free at the depot let an attacker repackage a parcel before or after transit.
- Burnished sticky tape on envelope flaps is not a reliable defence: historical police opened letters without breaking seals, letter writers used elaborate folding schemes for tamper evidence, and a forged envelope is easy now that organizations print their own stationery on colour printers.
- Transfer: if blank tokens, label stock, signing keys or provisioning credentials are obtainable by outsiders, the seal or credential built on them is worthless. Control and account for the blanks.

### Not protecting the right things

- When value is encoded two ways, criminals exploit or create the difference. Card terminals authorized against the magnetic stripe while paper vouchers were booked against the embossed number, so re-encoded stripes billed someone else (detail from the 1st edition). Holograms covered only the last four digits, leaving the rest open to re-embossing; all a hologram ever said was that the card had once been valid.
- Name the threat precisely: counterfeiting, alteration, duplication, simulation, diversion, dilution, substitution or something else. Against a poisoner with a syringe, shrink-wrap is not enough; you need a membrane that visibly and irreversibly reacts to tiny penetrations, which is still too costly for consumer goods.
- Transfer: when two representations of the same value exist (display versus stored value, client and server copies, a token's claims versus the database), decide which is authoritative and verify against it everywhere.

### The cost and nature of inspection

- Swap a bank card's hologram for a different picture and shopkeepers assume it was redesigned. New banknote launches are a bonanza for forgers while people are unfamiliar with them.
- The variety of passports, licences, letterheads and seals means inspectors often lack genuine samples, reducing inspection to primary level and losing tactile checks. Genuine documents are also obtained corruptly.
- In an experiment, seventy-one tamper-detection experts, told some products had been tampered with by low-tech methods, did no better than chance.
- A seal the public or minimally trained staff can verify without an online check remains an ideal. Tamper-evident packaging mainly reassures customers, reduces returns, shows due diligence and limits liability.
- People notice anomalies only in things they handle often, so rarely bought luxury goods are hard to protect; electronics makers shift to online registration.
- Enlisting the public to verify printed serial numbers online can align incentives, but false positives hurt innocent buyers: a legitimately bought PC flagged as running counterfeit software left its owner, not the seller, bearing the cost.

## Evaluation methodology

Assess a seal over its whole life, from design to disposal, and from the side of everyone who touches it. Group the questions this way:

| Stage | What to establish |
|---|---|
| Who verifies | The person who must catch a fake (a customer, a clerk, a trained inspector), how often they see the genuine article, what tools and training they get, whether anyone rewards them for reporting, and the measured rates of missed fakes and false alarms. |
| Attack testing | Real effort by a capable red team, against a definition of success agreed beforehand: forgery, undetected opening, an evidential dispute lost, or reputational damage. |
| Supplier and age | The vendor's own record at breaking rival products, and how much margin years in the field and cheaper tooling have eaten. |
| Materials and installers | Everyone who can obtain blanks, inks, or tooling by any route, and the installer who is careless or bribed: plan spot checks and records. |
| Fit and environment | Whether it covers the part an attacker wants, whether dirt, heat, cleaning, or vibration set it off or wear it out, and what a random failure costs. |
| Disputes | Whether the other side can find independent experts, whether a court will accept the vendor's claims, and what happens if the vendor changes hands. |
| Retirement | What a used seal recovered from the rubbish lets an attacker do. |

Seals are beaten by misleading people more often than by defeating materials. Look at motive, opportunity, skill, and accountability for each person who applies or checks one, be most wary when a hostile or corruptible party applies it, and judge error rates from the innocent user's and the court's point of view as well as the client's. The same whole-life review is what system assurance asks of any product.

## Outlook

- New markers (nanoparticles, ferrofluids, DNA) will keep appearing; they help only if they solve primary inspectability and the market problems.
- Automatic inspection is promising, as with cold-chain temperature loggers and chemical strips that change their barcode when a vaccine shipment overheats; regulated industries are good testbeds.
- Counterfeit and unsafe goods increasingly reach consumers through large online marketplaces, which may eventually face regulatory duties to inspect, much as platforms were forced to hire content moderators.
- A near-perfect counterfeit currency that lacked only features checked by bank counting machines, seen in tiny volumes among people of intelligence interest, shows that forgery may target a specific inspection level, and that volume and economics reveal intent.

## Related

- `../MonitoringAndMetering/monitoringAndMetering.md` — meters, tachographs and curfew tags whose seals are discussed here.
- `../TamperResistance/tamperResistance.md` — tamper-sensing membranes, smartcards and the limits of tamper resistance.
- `../LocksAndAlarms/locksAndAlarms.md` — physical protection and its threat models.
- `../Biometrics/biometrics.md` — signature and photo verification of documents.
- `../BankingAndBookkeeping/bankingAndBookkeeping.md` — cheque and card fraud, and bookkeeping origins of seals.
- `../NuclearCommandAndControl/nuclearCommandAndControl.md` — seals and unique surfaces in treaty verification.
- `../CopyrightAndDRM/copyrightAndDRM.md` — copy-detection marks and printer tracking codes.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — why inspectors and users miss anomalies.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — whole-life assurance, of which seal evaluation is a microcosm.
