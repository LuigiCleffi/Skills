---
name: security-monitoring-and-metering
description: "Security for devices that measure, meter or monitor in the attacker's custody: prepayment tokens and the STS electricity meter, smart meters and smart grids, ticketing fraud, odometers and engine chipping, tachographs and speed limiters, sensor defeats, the resurrecting duckling key model, curfew tags and GPS evidence, and digital postage meters, based on Chapter 14 (Monitoring and Metering) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing IoT or telemetry devices, prepaid credit, vouchers, tickets, top-up codes or offline tokens, usage-based billing, device pairing and key provisioning, location or GPS-based evidence, compliance logging or tamper detection, or when the user mentions meters, smart meters, tachographs, telematics, pay-as-you-drive, ankle tags, geofencing, postage indicia, replay, or the attacker owning the device."
---

# Monitoring and Metering

Meters and monitors differ from alarms because the device is usually in the hands of the person it measures, who wants it to read high (a taxi driver), low (a trucker or an electricity customer) or not at all (an offender on curfew). Design for an opponent with physical custody, plenty of time, help from bent fitters and staff, and an underground market for defeat devices. Expect most real losses from procedural fiddles and opportunistic exploitation of bugs, not cryptanalysis. Put the effort into stopping fraud that scales, keep petty fraud mildly inconvenient, plan for service-denial attacks that force fallback modes, and make the records good enough to survive as evidence in court. Some digital transformations succeed (prepaid electricity, postage) and others just do the old job worse (tachographs); know which you are building.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Design for an opponent who holds the device**, has time and help from insiders, and gains whether the meter reads high, low, or not at all.
- **Make fraud that scales infeasible and petty fraud mildly inconvenient**, diversifying keys per device so one stolen terminal does not expose a region.
- **Bind each token to one device and give it a unique identity**, so it fails in the wrong device and on second use, even out of order.
- **Fail closed on damage, power faults, and destroyed cards**, and limit any fallback mode in value and time, because rewarded failure becomes the attack.
- **Cross-check every measurement against an independent physical source**, since an encrypted sensor link can still carry false data.
- **Keep logs append-only with distinct, unambiguous event codes**, and store rich raw measurements rather than summary compliance flags.
- **Plan evidence so independent experts and non-expert courts can verify it**, including location error bounds, raw data export, and no secrecy that blocks examination.
- **Size counters, dates, and keys for the full deployment life**, minimise personal telemetry, and protect remote disconnect and update channels as critical infrastructure.

### Red flags

- A device in the customer's or subject's hands trusted to report honestly with no independent cross-check.
- A single master key in offline terminals or tokens; key derivation that a stolen vending device exposes for a whole region.
- Failure or damage that grants credit, unlocks service or switches to a weaker fallback mode.
- Token replay protection that remembers only the last serial, or refunds that leave copies valid.
- Environmental testing (brown-outs, surges, lightning, temperature) missing from the test plan.
- Counters, dates or serials sized for a few decades with no reset path on rekeying.
- Encrypted sensor links treated as proof that the measurement is genuine.
- Privileged maintenance roles that can rewind clocks or delete records; logs that are not append-only; ambiguous audit codes.
- Summary compliance flags stored instead of raw measurements.
- Location evidence presented without accuracy bounds, satellite geometry, or spoofing and jamming checks.
- Evidence systems run, tested and prosecuted by the same contractor, with specifications withheld from the defence.
- Fine-grained personal telemetry collected by default; remote disconnect without strong authentication and rate limits.
- Two controls bundled into one device or component so defeating one defeats both.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Which frauds must not scale, and the acceptable level of petty fraud | Per-device diversified keys, unique token IDs, central vending or issuance | Tests that a token fails in another device and on second use, including interleaved duplicates and out-of-order use |
| Behaviour on device failure, damage and power anomalies | Fail closed for credit and privileges; tamper and fault events logged and reported | Fault-injection tests for brown-out, surge, reset and storage corruption that confirm no credit gain |
| Key provisioning and pairing model (for example trust on first use with logged reset) | Imprinting, reset by privileged credential, indelible and distinct audit records | Tests that re-pairing requires the privileged credential and always leaves a distinct log entry |
| Independent cross-checks for measurements | Second sensor or external data reconciliation (feeder balancing, plate-camera sampling, route plausibility) | Tests that a simulated sensor defeat is flagged by the cross-check |
| Data granularity and retention for personal telemetry | Aggregation or on-device storage, retention limits, access logging | Review against privacy requirements; tests that raw data is not exported beyond policy |
| Evidence handling | Append-only signed logs, exportable raw data, documented verification tools for third parties | Review that an independent expert can reproduce verification; tests that logs cannot be rewound |
| Location accuracy claims | Report confidence bounds and quality indicators (satellite count, dilution of precision), spoofing and jamming detection | Tests with degraded and spoofed inputs; review of worst-case error |
| Lifetime of formats, counters and keys | Field sizes and rollover handling planned for the full deployment life, including rekey procedures | Tests at counter and date boundaries |
| Fallback modes | Fallback limited in value and time, with alerts when used | Tests that forced fallback (for example a destroyed card) triggers limits and alerts |

## Threat model for metering

- The subject of measurement may make the device over-read, under-read, or fail. Failure is itself an attack when the fallback is more permissive.
- Many systems produce evidence, so an opponent gains either by manipulating messages (for example replaying old ones) or by falsely claiming someone else did.
- Find the real threat, which may be internal. A postal service's metering looks like protection against customers, but its main loss was bulk mailers bribing postal staff to slip in truckloads of unpaid mail.
- Mutual mistrust is pervasive: competing companies, dishonest staff at every level, dishonest customers, and equipment in the attacker's custody.
- Low cost, wide distribution and no central key management or trusted staff make key management the recurring hard problem.
- Baseline IoT standards (no default passwords, protected keys, updatable software, minimal attack surface, user data deletion) are necessary but nowhere near sufficient; learn from systems that have been through rounds of attack and defence.
- Current note: the EU Cyber Resilience Act (2024) and the UK product security regime now make baseline IoT requirements such as no universal default passwords, vulnerability handling and security updates legal obligations for many connected products.

## Prepayment tokens

- Token systems (transport tickets, library copier cards, ski passes, laundry tokens, prepaid utility codes) aim above all to stop forgery at scale. Duplicating one ticket is easy and acceptable; an industrialised forger is not.
- Making every token unique and every device online stops replay, but makes the service fragile when the network or data centre fails. Often you must verify offline.
- Never protect offline tokens with one universal master key; a stolen terminal yields it and someone sets up in business. Diversify keys per device.
- Most people will not cheat unless someone makes it look easy and safe by industrialising it. Make petty fraud at least slightly inconvenient and make scalable fraud infeasible.

## Prepaid electricity and the STS design

- Prepayment let developing countries electrify millions of households without addresses or credit ratings; tens of millions of meters in about a hundred countries now use the STS specification. In developed countries it serves customers in debt and reduces bad debt; consumption also drops when cost is salient.
- A token is an encrypted instruction to a specific meter (for example, dispense a quantity of energy), sold as a 20-digit number, magnetic ticket or smartcard, buyable at shops, ATMs, by phone or online. Some tokens carry engineering functions such as tariff changes.
- Requirements: tokens hard to forge, useless in the wrong meter, and useless twice in the right one. Bind each token to one meter and give it a unique serial or random number.
- Each meter's key is derived by encrypting its ID under a vend key for the area (key diversification). That works when tokens are bought locally but real life added multiple retailers and commuters buying far from home, so protocols had to move meter keys between vending stations and settlement data back, like ATM networks. Online central vending from an HSM followed.
- Statistical balancing compares feeder meter readings with token sales to detect theft of power, but hoarded tokens and lying meter readers make it noisy: use it for investigation leads and as a check on bookkeeping, not as proof.
- Stolen vending machines became ghost vendors competing with the utility; removing one meant rekeying every meter in the area. The fix was a credit balance in the vending machine's security chip, decremented per sale and reloaded only when cash was banked: accounting enforced by a value counter at the point of sale. Small agents who could not pay sometimes dumped their machines and claimed theft (from the 2nd edition). Centralised online vending eventually replaced offline machines.

## What went wrong with prepaid meters

- Environmental robustness is security. A meter on a long rural line is effectively a microprocessor on a lightning conductor.
- Customers whose meters died in storms got credit for claimed unused value, then pushed live mains wires into meters to imitate lightning; one model gave unlimited credit when circuitry under the token slot was destroyed. Service-denial attacks became popular because failure was rewarded.
- Brown-out bug: one model jumped to maximum credit when voltage sagged. Youths threw chains over feeders to credit whole neighbourhoods. Brown-out testing had not been specified because developed-country environmental standards did not fit; a hundred thousand meters had to be reflashed and the vendor nearly failed.
- Other bugs: a meter that vended money's worth at a settable tariff (set it tiny and it ran forever); refunded tokens whose copies still worked, hard to blacklist because tokens are hoarded and used out of order (from the 2nd edition); a meter that remembered only the last serial number, so alternating two duplicate tokens charged it indefinitely.
- Breaches came from bugs and blunders found by accident and exploited opportunistically; some scaled and cost millions.
- Lessons:
  - Prepayment is cheap while you control the sales channel; selling through third parties (shops, banks, supermarkets) brings mutual mistrust, cost, complexity and risk.
  - Get the security infrastructure right first; later changes to business processes (selling far from home) are expensive when they touch keys.
  - Reuse proven technology (much came from ATM systems).
  - Use several experts; one will miss things.
  - Run long field trials; that is where errors and impracticalities appear.
  - Design out scalable fraud, which in practice meant centralisation; audit, energy balancing and inspection are still needed against rogue resellers and local corruption.
- A date counter squeezed into the token format rolls over decades later, forcing a costly key-change token for every meter. Design for a century, not a decade, and provide a way to reset counters on key change.

## Smart meters and smart grids

- Smart meters (two-way advanced metering infrastructure) promised remote reading, prepayment switching, fine-grained and demand-response tariffs, outage reporting and energy savings; for vendors they replaced long-lived cheap meters with costly short-lived ones.
- Privacy: per-minute or per-second consumption reveals occupancy, meals, showers and sleep, inviting predatory marketing, law-enforcement access, insider abuse and advertising. Decide measurement granularity and whether data stays in the meter or goes central.
- National security: a remotely commandable off switch in every home lets an adversary shut down the economy or extort the country. Treat remote disconnect and firmware update channels as critical infrastructure.
- Incentives decide outcomes. Meters work out where the distribution network owns them and buyers enforce interoperability (Spain's commodity meters); they fail where retailers, who profit from selling more energy, own them. Germany assessed and declined; New Zealand made them optional; Ontario and Britain pushed ahead to expensive failures, with benefits overstated, incompatible first-generation meters that lost function when customers switched supplier, security retrofitted late, and no measurable energy saving.
- Grid stability needs inertia (batteries, synchronous condensers) and outage-tolerant infrastructure, not smart meters; recent cascading blackouts were frequency events made worse by embedded generation. One blackout stranded commuters because trains tripped at the wrong frequency threshold and half needed a technician with a laptop to restart, a software bug made worse by a ban on remote updates.
- Demand response happens through dedicated capacity markets (standby generators, interruptible air conditioning), not domestic meters.
- Transfer: ask who pays, who benefits and who controls each device before assuming a "smart" upgrade will deliver; build interoperability and switching into requirements; add security at the start.

## Ticketing fraud

- Revenue sharing between operators creates incentives to manipulate where tickets are booked; design out stakeholders' incentive to cheat the split.
- The Mifare Classic break forced transport operators to add fraud detection.
- Airline tickets support an underground economy: tickets obtained with stolen cards, corrupt agency or airline staff, stolen air miles or hacked booking systems, sold through spam, affiliates, migrant communities and traffickers. Value determines whether such an ecosystem forms, and because many buyers are dupes you cannot simply arrest everyone holding a bad ticket.

## Vehicle monitoring

- Digital odometers turned mileage clocking into computer fraud. Engine-controller chipping serves car theft (the controller authenticates keys) and performance tuning, which manufacturers fight with tamper resistance.
- Vehicle event recorders collected crash data for years before disclosure provoked privacy protests. Pay-as-you-drive insurance black boxes give young drivers a motive to defeat them.
- Garages must be able to override vehicle security, yet some mechanics are criminals and helplines get abused for unlock codes; vehicle key management is hard (from the 1st and 2nd editions).

## Tachographs

- Fatigue causes far more truck crashes than alcohol, so Europe uses tachographs to record speed and hours; the same device drives the speed limiter. Bundling two controls in one device was a mistake: do not aggregate targets, because defeating one now defeats both.
- About 70% of convictions involved procedural fiddles, not tampering: ghosting (two drivers swapping trucks midway and inserting fresh charts so each appears to rest), wrong clocks, a hitchhiker passed off as co-driver, recording a common village name as start point, and records that vanish when an operator's office conveniently burns. Driver and operator often collude.
- About 20% involved tampering with the supply: loosening the gearbox sensor so pulses stop, seals wound to loosen instead of break (with bribed fitters; seals issued per workshop not per fitter made prosecution harder), shorted cables, blown fuses. Putting anti-lock brakes on the same fuse did not stop drivers.
- About 6% were instrument miscalibration, usually with a fitter's help.
- Under 1% were high-tech interruptors, remote-controlled boxes spliced into the cable to cut indicated speed in steps. Their real prevalence was much higher, they hide anywhere in the harness, and a sealed, calibrated unit contradicts police radar evidence in court.
- Enforcement differs by country (roadside checks, company audits, toll-booth average speeds), and drivers arbitrage between regimes, keeping documents where inspectors cannot reach them.

## Digital tachographs

- Driver cards hold 28 days, vehicle units a year; workshop cards calibrate, control cards let police read out. The move took longer than a truck's life.
- Going digital did nothing against procedural fraud and made ghosting easier during the transition (one analogue and one digital truck per pair of drivers). Operators adopted digital units early, which suggested they were easier to fiddle. Drivers now hold multiple cards, borrowed from occasional drivers or obtained under variant names in several countries; the cross-border duplicate database matched poorly until sharing became mandatory.
- Loss of fine-grained data: card memory limits (a smartcard chosen over a memory device for industrial-policy reasons) replaced a rich analogue trace with a binary infringement signal. Inspectors lost their feel for a wrong chart and evidence on routes (for example for illegal waste dumping). Rich, redundant raw data degrades more gracefully under attack than summary flags.
- System-level responses: fleet management systems reconciling tachograph, fuel, delivery and payroll data; sampling journeys against number-plate camera data (cameras first installed against terrorism, then extended to ever more offences); extraterritorial prosecution for records from the previous week; and, most effective, a legal change allowing roadside fines, which multiplied penalties collected. Legal and procedural fixes often beat technical ones.
- Digital signatures reached courts in volume, but judges could not verify hexadecimal printouts; police used conventional evidence handling (sealed disk images with copies for both sides and documented chain of custody). Plan for how evidence will be presented and verified by non-experts.
- Service denial: a driver can destroy his card with mains or vehicle voltage and drive for two weeks pending a replacement; because static kills some cards anyway, prosecution is hard. Card destruction has also been used against payment systems to force weaker fallback modes (from the 2nd edition).
- Powerful cards (workshop and control) can erase evidence: winding the clock back makes the intervening days unreadable, because the storage was not truly append-only. Vetting mechanics does not stop crooked firms that reincorporate behind nominee directors. Moving from shared master secrets to public-key cryptography limited the damage from one compromised card. Relay attacks could let a corrupt official's card in one country erase evidence in another (from the 2nd edition).
- Sensor-to-unit encryption against interruptors needed key distribution without an abusable hotline. The resurrecting duckling model (trust on first use with controlled reset) solved it: a new vehicle unit imprints on the first sensor that sends it a key and stays bound; a workshop card can kill and resurrect it to imprint on a replacement, and each resurrection is logged indelibly. One implementation used the same error code for rekeying as for power loss, which hid abuse. Make audit events unambiguous.
- The same imprinting model suits pairing medical sensors to monitors, consumer devices to remotes, and smart guns to a holder's ring with an imprinting delay that defeats a snatch (from the 2nd edition).
- Encryption does not secure the sensor: a gearbox simulator holds the real sensor and feeds it doctored motion, so a perfectly encrypted pulse train carries false data. Later regulations banned such devices and required a second, independent motion signal; the newest units add satellite positions at trip start and end and periodically, plus remote roadside readout, but stop short of full location history for privacy reasons.
- Transfer: secure sensing is harder than secure communication; cross-check a measurement against an independent physical source.

## Curfew tags and GPS evidence

- Tags let offenders and suspects serve curfews at home, cutting prison costs. GPS tags report location continuously for higher-risk subjects. Where defendants must pay for their own tags, poor people fall into debt or jail; judges treat monitoring orders as free and widen their use, with disproportionate racial impact.
- Court cases exposed unreliable technology and chaotic procedures: logs full of unexplained false alarms; one contractor supplied tags, back end, call centre and court interface and even brought the prosecution using its subcontractor's expert; cases were dropped as soon as the defence asked for equipment, specifications, false-alarm statistics and audits.
- GPS tags worn by terrorism suspects broke off after months and the wearers were jailed for tampering under secrecy orders, until defence lawyers spotted the pattern and the cases collapsed. Contractors were later found to have billed for people who were acquitted, imprisoned, abroad or dead, and were fined heavily, as were their auditors.
- Testing by court order showed tag straps broke during ordinary activity; the strap plastic, kept secret as commercially confidential, turned out to be prone to fatigue fractures. Never let commercial confidentiality block examination of evidence used to imprison people.
- GNSS limits: consumer accuracy around 10 m on average but much worse with few or clustered satellites (dilution of precision, tens of metres), snap-to-road software, multipath in built-up areas, jamming, and meaconing, which rebroadcasts signals from elsewhere so the device reports a false location, giving an alibi. Cheap software radios put jamming and spoofing within criminal reach. Know the worst-case error and the conditions that cause it, not just the average; better signal processing can detect multipath and spoofing.
- Police use tags on prolific minor offenders to check who was near each reported burglary; this may cut statistics by jailing addicts who need treatment, while diverting attention from capable offenders.

## Postage meters

- Mechanical meters printed dated indicia and kept sealed value counters read at the post office; reset by phone used one-time recharge codes and later DES codes tied to the counter, so a firm that lied about usage could not recharge.
- The digital design: a tamper-resistant processor (in the meter, or behind an online service) holds a value counter and key, and prints machine-readable indicia carrying origin and destination postcodes, meter ID, date, rate, total dispensed and remaining credit, authenticated cryptographically. Inspectors sample mail at sorting centres and check that each piece is franked and on a plausible route.
- A Clark-Wilson style balancing control: an ascending register (total ever dispensed) plus a descending register (credit left) must equal the total ever authorised; on mismatch the meter locks until inspected. Treat such meters as a distributed mint (from the 2nd edition).
- Threats: stolen meters, tampered meters, genuine meters used by unauthorised people, underpaid indicia and copied indicia, plus subtleties around certified and reply mail.
- Experience moved the industry from digital signatures to MACs. Signatures were elegant but expensive to verify at thousands of items a minute, and verification happens centrally in offline batches anyway, catching patterns of abuse rather than single pieces. With central HSMs and diversified per-meter keys, a two-digit MAC suffices to detect systematic abuse in time. Choose mechanisms for how verification actually happens.
- Outsourcing cryptography to meter vendors means indicia are checked only in the home postal system, which moves the best bribery point to the border.
- An online stamp that phoned home when printed made a paper jam cost the user the stamp, so users copied stamps. The better design greylists on print and blacklists only on use: prevent double use, not double printing. Control the event you actually care about.
- Digital postage succeeded: better control, new prepayment and online business models, better cash flow.

## Related

- `../BankingAndBookkeeping/bankingAndBookkeeping.md` — value counters, balancing controls and ATM-derived key management.
- `../LocksAndAlarms/locksAndAlarms.md` — service denial, false alarms and the Mifare Classic break.
- `../TamperResistance/tamperResistance.md` — protecting keys and counters in devices held by the attacker.
- `../SecurityPrintingAndSeals/securityPrintingAndSeals.md` — seals on sensors and tamper evidence.
- `../ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — GNSS jamming and spoofing.
- `../../Fundamentals/Protocols/protocols.md` — replay, freshness and the resurrecting duckling.
- `../../Fundamentals/Economics/economics.md` — stakeholder incentives behind smart meter failures.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — location tracking, telemetry and privacy law.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — designing for long deployment lifetimes.
