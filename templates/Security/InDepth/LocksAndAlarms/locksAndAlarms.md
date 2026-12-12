---
name: security-locks-and-alarms
description: "Physical protection as a systems problem: the deter-detect-alarm-delay-respond model, attacker grades, crime prevention through environmental design, walls and barrier ratings, mechanical lock bumping and master-key attacks, electronic and card locks (the Mifare Classic break), alarm sensors, false alarms as denial of service, feature interactions with fire and power, and attacks on alarm communications, based on Chapter 13 (Locks and Alarms) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when designing or reviewing physical access control, badge or door-controller integrations, smart-building or IoT security, heartbeat and liveness monitoring, alerting pipelines that must resist alert fatigue, data-centre or server-room protection, or availability under deliberate false alarms, or when the user mentions locks, badges, access cards, alarms, CCTV, intruder detection, heartbeats, alarm fatigue, or physical security."
---

# Locks and Alarms

Physical protection is security engineering like any other: analyse the threat, design equipment plus procedures, then test. Judge the whole chain of deterrence, detection, alarm, delay and response, not any single lock or sensor. Assume most locks can be opened and most sensors bypassed, so the system rests on detection that cannot be silenced and a response that arrives in time. Alarm systems are the classic case of a security policy built on availability: you care little who learns of the intruder or who raised the alarm, but very much that the warning gets through. Learn from them how to resist denial of service, including the attack of making defenders believe the alarm is unreliable.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Design the whole chain of deter, detect, alarm, delay and respond**, checking that the barrier holds the intruder longer than the response takes to arrive.
- **Name the attacker grade and design for the highest one expected**, because controls built for opportunists fail against skilled professionals or state teams.
- **Assume locks open and sensors can be bypassed**, so protect critical rooms with detection, access logging and a response rather than keys alone.
- **Require an authenticated, fresh heartbeat and alarm on its loss, delay or replay**, treating silence on the channel as an attack, never as health.
- **Budget and measure false alarms**, confirming events with a second sensor or video and injecting regular tests, since induced false alarms wear down the responders.
- **Use open credentials with modern cryptography and online revocation**, avoiding proprietary ciphers, short keys or keys derived from printed identifiers, and plan credential migration from day one.
- **Run two independent communication paths on different carriers and vendors**, with an alarm when either path is lost.
- **Decide explicitly which rule wins when fire, power-loss, failover or maintenance modes meet security**, and require two people for alarm maintenance and access-list changes.

### Red flags

- Physical security left to facilities or contractors with no review by the security team.
- Server rooms or network cabinets protected only by mechanical or master-keyed locks with no intrusion detection or access logging.
- Badge systems on legacy 125 kHz or Mifare Classic cards, or credentials that can be read at a distance and replayed.
- Encryption keys derived from serial numbers, MAC addresses or other printed identifiers.
- Monitoring that treats silence as health instead of requiring an authenticated heartbeat.
- A single communications path or single carrier for alarms or a hosting site.
- Alert pipelines with a high false-positive rate and no plan to reduce it; responders who have learned to ignore a channel.
- Fire, failover or maintenance modes that silently disable intrusion detection or access checks.
- No procedure for staff coercion, and maintenance or testing done by one person.
- Revocation that requires replacing hardware.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Attacker grade and assets for each site or device class | Threat model per facility and per integration | Review that controls match the highest grade expected, not the most common |
| Liveness design for alarms and monitored devices | Authenticated, freshness-protected heartbeats; the monitor raises an alarm on loss, delay or replay | Tests that a missing, delayed, replayed or slowed heartbeat raises an alarm |
| Alarm thresholds and false-alarm budget | Tunable thresholds, correlation, secondary confirmation (for example video or a second sensor) | Measure false and missed alarm rates; inject test events regularly and track response |
| Credential technology and migration path for doors and devices | Open, multi-vendor credentials with modern cryptography; central online revocation | Tests that revoked credentials fail promptly; review against known-broken card types |
| Communication redundancy | Two independent paths, different carriers and vendors, with path-loss alarms | Failover tests that cut each path and confirm the alarm and continued reporting |
| Precedence between safety, maintenance and security modes | Explicit rules and logging for each mode change | Tests that triggering a safety mode is logged and alerted, and does not silently disable all sensors |
| Dual control for alarm maintenance, key ceremonies and access-list changes | Two-person approval workflows | Tests that one person cannot disable sensors or add access alone |

## Why software engineers own this

- Information security fails if an attacker gets physical access at the factory, in shipment, before installation or in the server room.
- It is easier to teach physical basics to a systems engineer than the reverse, so the interactions between physical and logical controls fall to the systems person.
- Contractors who understand little about systems often build the installations you will be asked to assess; give informed, diplomatic advice.
- Modern locks and alarms are networked computers with cryptography, protocols and firmware; buyers who are architects or facilities managers cannot judge them.
- Unify operational security across physical, business and information domains. A strong vault is pointless if someone can inject a fake delivery order into your system and send a courier to collect the goods from reception.

## Threats and the deter-detect-alarm-delay-respond model

- Use the five steps: **deter** (hard measures such as walls, soft ones such as being inconspicuous), **detect** with layered barriers and sensors, **alarm** to summon a response, **delay** long enough, **respond** in time. Add entry control for legitimate staff and operational controls, including plans for coercion such as a manager's family being taken hostage.
- Security is not a scalar: a device is only secure relative to a named attacker and a stated environment, so always specify both.
- Grade attackers rather than assuming one generic burglar:
  - an unskilled opportunist after something to sell quickly;
  - an experienced career burglar with street lore but limited intelligence;
  - a highly skilled professional (the art thief with a respectable cover) who plans, studies alarms and may recruit an unskilled insider such as a cleaner;
  - a state-backed team with military training, technical support, resources and possibly suborned skilled insiders, whose missions include covert entry to plant bugs or malware.
- Most commercial and data-centre physical defences are designed against the skilled professional. Do not design for a lower grade and hope to keep out a higher one; that mismatch causes many real failures.
- Weight the steps by opponent: against opportunists, deterrence; against state teams, detection is near certain, so delay until an armed response arrives; against professionals, decide whether your weak point is detection, delay or response.
- Embed operational controls in the culture, and sell them to staff as protection for themselves.

## Deterrence and environmental design

- Make the asset anonymous and inconspicuous: a nondescript building, or part of a floor in an ordinary office block. Then limit and control who knows where it is; the location of critical sites is itself sensitive information, handled like other classified data (from the 2nd edition). Moving to third-party cloud removes much of this burden.
- Location matters. Visible protection may just push crime next door; invisible protection that gets criminals caught protects a whole neighbourhood. Hidden car-tracking tags produced social benefits far above their cost to the owner, because thieves and chop shops were caught.
- Crime prevention through environmental design: natural surveillance by residents and passers-by, defensible small spaces people feel they own, windows overlooking paths and car parks, railings you can see through rather than walls, single egress points so intruders fear being trapped (CCTV deters mainly where there is a single exit), and active communal areas. Bright floodlights create glare and shadows; razor-wire fences signal that no one is in control.
- Offenders differ and are not all rational; design for several types.
- Broken windows: fix small signs of neglect quickly before they invite larger abuse.
- Situational crime prevention: raise effort and risk, cut rewards and provocations, remove excuses, and treat each threat separately (joyriding, getting home, parts theft and export gangs are different problems needing different measures). This is close to what security engineers do.
- Transfer to software: keep small anomalies from accumulating (unfixed warnings, stale accounts), make abuse visible to many eyes, and split abuse problems into distinct threat types before choosing controls.

## Walls and barriers

- First decide what you are protecting. Banks and retailers moved to handing over whatever cash is in view because a robber can always threaten people; one chain moved safes to the front of stores, in view of staff, customers and CCTV, and both safety and sales improved. Protect people before property.
- Do not fixate on rare dramatic threats (vehicle bombs) while ignoring mundane ones: strong walls with a flimsy roof let a protester stop a chip plant by cutting a hole and starting a fire.
- Barrier standards rate how long a wall, roof, door or safe resists given tools. Ordinary building materials give almost no delay; doors yield to battering rams. Use reinforced concrete and steel frames for vaults and data centres, but remember that a team with all weekend can drill through even thick concrete (the Hatton Garden burglary, which also used a fake phone engineer to tamper with the alarm and a jammer to block its signal).
- Certifications assume outdated tools: steering locks rated against body weight fail to a scaffolding pole; vaults rated for minutes fall faster to angle grinders, thermic lances or explosives. Barrier ratings only mean something together with the detection and response you can rely on.

## Mechanical locks

- Pin-tumbler locks can be picked with skill and tools; bumping deskills it. A key cut to the deepest position at every pin, tapped while turned slightly, bounces the pins to the shear line. Publicity in the mid-2000s showed most domestic and many commercial locks were vulnerable, and started an arms race.
- Locks once certified as unpickable were defeated by combinations of a simple tool, bumping and picking. Others failed through installation (a high-security cylinder turning a soft metal cam) or bypass (a screwdriver reaching the bolt through the keyway, unknown to the maker for decades).
- Standards for high-security locks test picking and drilling but not necessarily bumping. Buyers face a market for lemons: glossy marketing, little technical content.
- For homes, locks barely matter because windows offer alternative entry; alarms and signs of occupancy deter more.
- Master-key attack: with one legitimate key and blanks, an insider finds master bittings one pin at a time by trial, needing only a dozen or so attempts. Master keying gives convenience to the burglar too. Resistant designs exist but most fielded systems are vulnerable, and 3D printing from photographs makes copying easy.
- Revocation is the core problem. Lost or copied keys, especially with building-wide sidebars, mean replacing every lock. Large mechanical systems lock the owner in to the vendor more than they lock out burglars.
- Expect a career burglar to open almost any house lock without trace, and professionals or state teams to open most commercial locks. Protect server rooms with detection, not just keys.

## Electronic locks and entry control

- Electronic locks win because revocation is easy and access can vary by time, but integrating mechanical, magnetic and cryptographic parts is hard and failures are only found by testing.
- The real problem at scale is managing hundreds of doors across many buildings. Integrated systems can know who is where, line that up with information policy (alarm if someone without clearance is present while classified material is handled), track objects, save energy, and revoke instantly when online.
- The entry-control market is concentrated, proprietary and lock-in driven (proprietary cabling and card formats make cheap locks expensive). Buy entry control like any IT system: total cost of ownership, open standards, multi-vendor cards, extensibility, maintainability, and policy at a useful level of abstraction rather than a raw key-to-door matrix (from the 2nd edition).
- The Mifare Classic break: a proprietary cipher limited to 48 bits by export controls, plus a weak random number generator and a protocol leaking keystream through error messages, was reverse engineered and broken. Cards in tens of thousands of buildings became clonable by anyone who got brief proximity, including with a reader hidden in a coffee cup at lanyard height, or a fake reader that harvests cleaners' and patrol staff's master cards. The vendor tried and failed to suppress the research.
- Aftermath lessons: business models collapsed when compatible cards became cheap; "hardened" cards using the same weak cipher were broken again; the stronger successor fell to a timing side channel; signing a weak credential only proves it is a genuine weak credential. Migration was forced either to a full rip-and-replace or to staying with the incumbent. Multi-technology readers (cards, NFC, Bluetooth, UWB) eased transitions.
- Transfer: avoid proprietary cryptography and short keys; plan crypto agility and credential migration from day one; treat a credential that can be read at a distance as clonable.

## Alarms and sensors

- Alarms cover far more than burglary (freezer temperatures, booby traps) and teach the general problem of service denial.
- The film version of an art theft (rope through the roof over pressure mats) is rare. Reality is simpler.
- Do not be captivated by sensor technology. An ultra-sensitive fibre on a painting is beaten by a thief who hides in a cupboard until closing, grabs the painting and runs; the alarm sounds but the response arrives too late. Account for everyone who entered during the day, sweep for stay-behinds, and work out the response time.
- Entry control is routinely defeated by tailgating and helpful people holding doors. Serious physical security needs serious control of people. The first recorded use of RSA was to sign entry credentials at a nuclear site.
- Over-reliance on new technology blinds people to common sense (the Titanic effect).
- Every sensor has a defeat: vault the fence, move slowly past motion detectors, go through the wall instead of the switched door. Choosing a good mix of sensors takes skill, which experience does not guarantee.
- False alarms are the core problem. Moving air, traffic, storms and lightning trigger sensors. The closer to the protected object, the lower the achievable false alarm rate; yet the perimeter, where false alarms are hardest to suppress, is where early detection buys the delay you need.
- Deliberately induced false alarms are denial of service against the response force: trigger the alarm on a stormy night without leaving evidence, wait for the guards to find nothing, repeat, then go in once they stop coming. Operators degrade when more than about 15% of alarms are false; police stop responding after a handful of false alarms a year.
- Remote video confirmation helps, but attackers can cut lights, start fires or trigger alarms elsewhere to saturate it.
- Time is the attacker's ally: vegetation blocks beams, fences go slack, guards grow complacent, criminals learn. Schedule maintenance and re-testing.
- High-security sites use several perimeters: an outer fence for animals and drunks, sensored ground, an inner fence with beams, and a building strong enough to delay until response arrives. Where space is expensive, protect what you can; thieves have entered unalarmed neighbouring shops and cut through the shared wall.

## Feature interactions

- Power cuts leave sites dark and unprotected; provide backup power for alarms and their communications.
- Fire and intrusion conflict: a timed smoke device can make the system ignore motion sensors and the dispatcher focus on fire trucks, while the thief exits in the confusion with a ready excuse. The largest museum burglary used arson near a substation to cut power and streetlights. Nuclear sites may have contradictory lockdown and evacuation rules.
- Gas fire suppression (CO2 or nitrogen) in server rooms can kill untrained people; nitrogen is more dangerous because falling oxygen does not trigger panic.
- Transfer: map how safety modes, failover and maintenance modes disable security checks, and decide which rule wins when they conflict.

## Attacks on alarm communications

- Attack the wiring: cut a sensor's cable while staff are distracted and return later. Insiders may be bribed, seduced or coerced; tiger kidnappings of depot managers and bank keyholders produced some of the largest robberies. Require two people for alarm maintenance and testing, carry dual control through in depth, and brief staff that controls protect their families. Ask how you would design if half your staff were convicts on day release, or if a few worked for a gang.
- Protect communications with encryption rather than buried or pressurised cables. Either the controller streams an authenticated pseudorandom heartbeat and the monitoring centre assumes the worst if it stops, or the centre sends random challenges that must be answered, as in identify-friend-or-foe.
- Typical blunders: weak or short keys; replay of a recorded heartbeat slightly slowed to build up minutes of slack; and using the device serial number as the key, which appears on invoices and can be social-engineered from a junior employee. Substituting a box that always reports all is well (spoofing) is old: thieves held a line at constant voltage decades ago. Buy controllers discreetly to avoid spiked units.
- The strongest attack: cut the communications line and watch whether the responders leave without staying on guard; if they do, the intruder has hours. Variants include ramming the kerbside junction box, blowing up an exchange, or cutting cables serving many premises and even police stations to saturate the response. Broadband and cellular links change nothing; jamming defeats radio paths.
- Future versions target the monitoring company or network with distributed denial of service, setting off thousands of alarms at once. Anonymous alarm communications make targeted denial harder.
- Require two independent communication paths for high-value sites (traditionally wireline plus cellular; two cellular services can be jammed together). The highest nuclear categories require an on-site control centre and armed response.
- For hosting centres, network links are the soft spot: run at least two buried fibres to two carriers with equipment from two vendors, operate more than one site, and ask who might dig, who knows where, and whether you would notice.
- Plan for angry people at the workplace (spouses, former staff, customers), including armed ones where firearms are common.

## Lessons for system design

- Most locks can be defeated (bumped, photographed and printed, cloned), so detection and alarms matter.
- Service denial is often the hardest and most important part of a secure design; alarm engineering is a rich source of experience.
- Look at the whole chain from deterrence to response.
- The outermost defences are the ones you would most like to rely on and the ones you can rely on least.
- The trade-off between missed alarms and false alarms (the receiver operating characteristic) is everywhere in security; choose the operating point deliberately.
- Keep people alert where almost all alarms are false: frequent test injections help. Airport screeners tested several times per shift missed about a fifth of test threats; tested once, they missed most.
- Know what actually goes wrong, not what crime fiction suggests.
- Do not leave the technical parts to specialist subcontractors; critical issues fall between them.
- Current note: building systems (access control, CCTV, alarm panels, building management) are now networked IoT devices with known risks from default credentials, unpatched firmware and exposure to the internet; segment them and include them in vulnerability management.

## Related

- `../BankingAndBookkeeping/bankingAndBookkeeping.md` — dual control, coercion and insider threat.
- `../MonitoringAndMetering/monitoringAndMetering.md` — tachographs, meters and other systems where the attacker owns the sensor.
- `../TamperResistance/tamperResistance.md` — devices that detect penetration and erase keys, the alarm idea in miniature.
- `../SideChannels/sideChannels.md` — timing attacks on card cryptography and acoustic attacks on keys.
- `../ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — jamming, false alarms and operator saturation in military systems.
- `../NuclearCommandAndControl/nuclearCommandAndControl.md` — the highest attacker grade, delay and armed response.
- `../../Fundamentals/Opponents/opponents.md` — attacker capabilities and motives.
- `../../Fundamentals/Economics/economics.md` — lock-in and markets for lemons in the lock and entry-control industry.
