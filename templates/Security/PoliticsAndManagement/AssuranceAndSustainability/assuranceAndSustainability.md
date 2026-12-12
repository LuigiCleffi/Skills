---
name: security-assurance-and-sustainability
description: "How to gain and demonstrate confidence that a system will not fail in a given way, and keep it safe and secure over a long service life, covering assurance versus evaluation and compliance, the lemons market, relying-party versus vendor-paid evaluation, insurance labs, safety regulation of medical devices, aviation and cars, the Orange Book, ITSEC, FIPS 140, the Common Criteria and protection profiles, certification games and the principle of maximum complacency, ISO 27001 and process assurance, reliability growth models, the attacker's statistical advantage, hostile review and bug bounties, open source, security testing, formal methods and fault seeding, the entanglement of safety and security, the EU Cybersecurity Act, the Sale of Goods Directive and long-term software maintenance, based on Chapter 28 (Assurance and Sustainability) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when deciding whether a product is ready to ship, choosing or pursuing a certification, preparing evidence for auditors, insurers or regulators, planning a support and update period, designing post-market monitoring, estimating remaining bugs, deciding on open sourcing or a bug bounty, or when the user mentions assurance, evaluation, Common Criteria, EAL, protection profile, FIPS 140, ISO 27001, SOC 2, Cyber Essentials, certification, safety case, medical device, ISO 26262, 737 MAX, MTBF, reliability growth, penetration testing, bug bounty, end of life, support period, Cyber Resilience Act or right to repair."
---

# Assurance and Sustainability

Assurance is your estimate of how likely a system is to fail in a particular way, and it is no longer a one-off verdict. A certificate from years ago says little about a product patched monthly; what matters now is how capable, motivated people tried to break it, how fast you learn of and fix failures, and how long you will keep doing so. Treat evaluation schemes as political and economic artefacts that are often captured by vendors and used as liability shields, measure dependability for real, prefer hostile review to friendly review, and plan to maintain safety and security for the whole service life of the product, which for durable goods may be twenty years or more.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Base confidence on current evidence**: how capable attackers tried to break the system, how fast failures are learned of and fixed, and patch status, not on a past certificate.
- **Buy hostile review from people rewarded for breaking things**, through bug bounties, paid-per-bug testers, and external penetration tests, and track findings and time to fix.
- **Choose certifications for the real risks they cover**, and check that their scope includes the parts attackers target, such as the operating system, interface, and administration.
- **Publish a support period and build a signed, rollback-protected update path** that works on the oldest supported build, with rotatable keys and replaceable root certificates.
- **Analyse safety and security together**, asking for every hazard whether an adversary could trigger it on demand, and avoid resting a critical function on one sensor.
- **Measure dependability rather than assume it**: track discovery and fix rates per release, and estimate remaining bugs with seeded faults or reviewer overlap.
- **Keep critical mechanisms small enough to verify**, because reliability grows only with testing time and attackers need just one bug the defender missed.
- **State security intent explicitly in code** through audited primitives for constant-time comparison and secret wiping, and test that it survives compiler optimisation.

### Red flags

- A product's security argument rests on a certificate rather than on current patch status and hostile testing.
- The certificate's scope excludes the parts that matter (the operating system, the user interface, the signing display, administration).
- The evaluator was chosen and paid by the vendor and is cheaper or faster than its rivals.
- ISO 27001 or a similar management certificate is offered as evidence of technical security.
- No stated support period, no update mechanism, or update infrastructure that depends on a server with no continuity plan.
- Default or shared passwords on shipped devices.
- Embedded root certificates or pinned keys with no rotation path.
- Safety and security analyses kept in separate documents by separate teams.
- A critical function relying on one sensor or one data source.
- Test results from the lab treated as a prediction of field reliability, or reliability claims not backed by testing time of the same order.
- Reviews done only by people who want the system to pass.
- Field incident data collected but not analysed, or withheld from investigators.
- Constant-time or zeroisation code with no test that the compiler kept it.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Support period and end-of-life policy | A published support period, update channel, signed updates with rollback protection | Tests of the update path on the oldest supported build; review of the published policy |
| Which certifications to pursue and why | Evidence collection mapped to real risks, not just the scheme | Review that scope covers the parts attackers target |
| Hostile review budget | Bug bounty, external penetration tests, red team, open-source engagement | Track findings, time to fix and reward levels as metrics |
| Post-market monitoring | Telemetry and incident logging of what the system sensed, decided and why, with privacy controls | Review that incidents feed back into requirements and tests |
| Trust anchors and crypto agility | Updatable root stores, key rotation, algorithm negotiation | Tests that rotation and root replacement work on fielded versions |
| Safety and security co-analysis | A single hazard and threat analysis with an adversary at each component | Review that every safety hazard has been checked for deliberate triggering |
| Reliability measurement | Bug-tracking data on discovery and fix rates; seeded faults or reviewer-overlap estimates | Review of trends per release; alerts on senescence |
| Security intent that compilers might remove | Audited primitives for constant-time comparison and secret wiping | Tests or binary inspection that the protections survive optimisation |

## Assurance, compliance and sustainability

- Assurance asks whether the system works and how you know. Compliance asks how you satisfy others about it. Sustainability asks how long it will keep working.
- Two old models no longer hold: online devices patched monthly, and offline devices (cars, medical equipment) tested exhaustively before sale and then left alone. Now cars and medical devices are online and must be patched online.
- The framework is incentives, policy, mechanism and assurance. Incentives sit outside formal assurance but shape everything; policy is often wrong (protecting the wrong things); mechanisms interact with policy; assurance used to mean correct implementation of the agreed policy and is now increasingly about the vendor's future commitment to patch.
- Usability cuts across all four. Most failures have a human component, and developers are users too: they run code as administrator, request excessive app permissions, and accept insecure library defaults such as ECB mode.
- Customers and vendors want different things (from the 2nd edition): a rational user might want high usability, moderate assurance, strong mechanisms and simple features; platform vendors racing for market dominance ship rich features, weak mechanisms, low assurance and poor usability, then add security later in a form that locks customers in. Governments want commercial products with high assurance and multilevel features, which markets will not supply.
- Assurance is a dynamic, political and economic process, like code: your policy and test suite have bugs too.

## Evaluation

- Evaluation addresses the lemons market: when buyers cannot judge quality, bad products drive out good ones. Locksmiths' secrets were known to burglars, not customers; most buyers of consumer software and even many banks cannot assess security themselves.
- Ask two questions of any scheme: does the relying party or a third party do the evaluation, and is the standard static or updated as attacks improve?
- The deeper problem (from the 2nd edition): the party who builds protection and the party who relies on it differ. Crookedness can be an emergent property of everyone following departmental incentives, as when a manager buys a big-name product known to be weak because it protects them from blame, and the end customer who bears the risk has no say. Most schemes also ignore usability, internal control and governance.

### Alarms and locks

- Insurer-funded labs (Underwriters Laboratories since the 1890s) spend a fixed budget looking for flaws, then approve, reject or demand changes. Incentives roughly align because insurers bear losses, though labs live on testing fees.
- Standards lag attacks: a lock certified against picking may fall to bumping; vaults rated for minutes fall faster to modern cutting tools. Some countries' labs withdraw certificates as attacks improve; others will not, for fear of lawsuits. Mature industries with few players resist updates more than growing competitive ones.

### Safety regimes

- Safety regulators appear one industry at a time after scandals or disasters: the FDA after patent-medicine abuses, US air safety bodies after fatal crashes, NHTSA after a campaign against unsafe cars. Car makers disclaimed safety responsibility for decades until forced.
- The EU harmonised product liability (1985) and became the world's leading safety regulator. High-risk goods need independent type approval; low-risk goods are self-certified with a CE mark, which removes some excuses after an accident. Because the EU sets the industry norm, US courts and vendors follow it too.

### Medical devices

- Therac-25 killed patients through a software bug that surfaced as a usability failure (editing parameters too fast put the machine in a dangerous state).
- Infusion pumps kill roughly as many people as cars. Two units sold under one model name use different keys to increase a dose; hospitals mix half a dozen vendors' interfaces; nurses press the wrong button. Regulator review is a short paper exercise, often without the device, and usability lay outside its scope; marketing different devices under one name minimises compliance cost.
- The usability engineering standard for medical devices (IEC 62366) now asks makers to mitigate hazards, not just warn of them, but it is basic; safe number entry alone is a specialist field.
- Pre-market testing is not enough; post-market surveillance and public incident databases are needed (the EU medical device regulation now requires them). Diffuse, low-visibility harm gets little attention and the nurse gets blamed, not the purchasing decision.
- Interface standardisation follows visibility of harm: car pedals are now standard; early cars were not.

### Aviation

- Strong incentives (expensive aircraft, front-page crashes, pilots' own lives, type ratings) pushed vendors to standardise cockpits across models.
- The 737 MAX shows regulatory capture and cultural decay: the FAA delegated much certification to Boeing; finance-led management sidelined engineers. To fit larger engines without recertifying the airframe, Boeing added MCAS, which relied on one angle-of-attack sensor, could demand extreme force on the yoke, was not analysed for unintended activation, was missing from the pilot manual, and had its disagree warning sold as an option. After two crashes and 346 deaths, the fix combined software (both sensors, one activation, limited authority), procedures, training and the regulator taking back inspection.
- Lesson: safety is not just testing. Psychology, incentives, institutions and power matter; risk measures turn into compliance exercises done at minimum cost. Do not split problems into "software" versus "aerospace", or "safety" versus "security"; understand the whole system.

### The Orange Book and ITSEC

- The US Trusted Computer System Evaluation Criteria (1985 to 2000) defined classes from C1 (some access control) and C2 (carefully configured commercial systems), through B1 (mandatory access control and labels), B2 (formal policy model, covert channel analysis, trusted path, serious penetration testing) and B3 (minimal, tamper-resistant TCB that mediates every access), to A1 (formally verified design). The class determined which mix of classifications a system could hold.
- It was a relying-party scheme run at government pace; evaluations took years, evaluated products were always obsolete, and the market stayed small.
- Europe's ITSEC introduced vendor-paid evaluation by licensed commercial labs (CLEFs). Vendors then shopped for the easiest, cheapest, fastest lab; licences were never withdrawn.
- Independent verification and validation (from the 2nd edition): NASA and nuclear programmes hired a competitor of the builder and paid per bug found, with zero defects as the target. That is the relying-party model working.

### FIPS 140 and HSMs

- FIPS 140 certifies cryptographic modules through independent labs and remains popular in the US.
- It covers hardware, not application software, so certified HSMs can still run vulnerable APIs, legacy modes and weak algorithms mandated for compatibility. Payment industry (PCI) rules now fill some of that gap.
- The gap between levels 3 and 4 is large: level 3 can be met with epoxy that a knife removes; level 4 is very hard. Vendors market an informal "level 3.5" and use the Common Criteria abroad.
- Current note: FIPS 140-3 (aligned with ISO/IEC 19790) has replaced FIPS 140-2 for new validations.

### The Common Criteria

- The Common Criteria replaced national schemes in the 1990s, following the ITSEC model: vendor-paid evaluations by licensed labs, mutually recognised.
- The innovation was evaluation against a protection profile (PP): security functional and assurance requirements for a class of product, from operating systems and firewalls to smartcards and voting machines. Cryptography, emission security and administrative procedures were excluded.
- Vocabulary: the target of evaluation (TOE); evaluation assurance levels from EAL1 (functional testing) to EAL7 (formally verified design), with EAL4 the usual commercial ceiling and "EAL4+" adding some higher requirements; a security target (ST) refines a PP for a specific product; catalogues of threats, assumptions, organisational policies, objectives and assurance requirements; a rationale maps threats to objectives and back.
- Profile quality varies widely. Smartcard profiles stressed secrecy of the chip design while real attacks used probing and power analysis; vendors pushed an air-gapped development requirement mainly to raise competitors' costs.

### What goes wrong with the Common Criteria

- Cost and delay (millions of euros and years for a new HSM vendor) make it a moat for incumbents.
- Administrative security and usability are out of scope; user interfaces are someone else's problem.
- Sponsors write profiles to rig markets and to cover what they can easily do (evaluate the boot code, leave the operating system out of scope). Some CC-certified HSMs had API attacks.
- Sound profiles get mapped badly onto applications. EU qualified signatures certify the card, HSM and signature activation module, but the PC or phone that decides what gets signed is outside scope, so malware gets a "secure" signature on whatever it chooses; lobbying brought remote signing services inside the scheme.
- The criteria assume waterfall development and put re-evaluation out of scope, so they cannot handle monthly patches (FIPS has the same flaw; PCI copes better).
- They are technology-driven when business processes should drive protection. Security is a property of systems, not products (paper ballots beat voting machines).
- Rigour and cost vary by country, and nobody inside the system can say so publicly.
- The brand is not defended: devices described as "evaluated" but never registered can be insecure, and the scheme says that is not its problem. Liability is out of scope entirely.
- Assessment: lean on such a certificate as on a rubber crutch, useful for persuading judges or procurement officers but not for bearing weight.
- Collaborative protection profiles (from 2015) aimed at one industry-agreed profile per product class, but outside Europe they became marketing (a "secure" fax machine that simply works like a fax) and blur the difference from older, stricter evaluations.
- Current note: the EU's first scheme under its Cybersecurity Certification Framework, EUCC (2024), is based on the Common Criteria and replaces the SOG-IS arrangement in the EU.

### Certification games and the principle of maximum complacency

- Lerner and Tirole's model of forum shopping: a sponsor picks a certifier, the certifier examines and may demand changes, users decide. Usually the principle of maximum complacency wins: sponsors pick one lenient certifier and resist improvement. Competition improves quality only when the certifier cares more about users' outcomes than sponsors do (sustainability labels) or when users have no market power and reputation drives everything (elite universities).
- Standards bodies built on patent pools produce insecure, hard-to-fix standards and cartels (smart meters, mobile network standards and their vendor-paid quick assessments).
- In payment devices, the certifier's real role is a liability shield: the bank argues it followed industry standards, so the vendor works only hard enough to satisfy a certifier competing on price. Card brands set up PCI to take that role, and it protects banks more than merchants.
- EU signature law gives special force to certified but insecure products, acting as a tax rather than a protection.
- Voluntary cheap certification causes adverse selection: websites carrying a privacy trust seal were more likely to be malicious, because weak firms bought seals and strong brands did not.
- Lobbyists rarely want regulators abolished; they want them captured, as moats against startups and as liability shields.

### Next steps in certification

- The EU Cybersecurity Act (2019) strengthened ENISA and set up an EU certification framework with three levels: basic (vendor self-assessment), substantial (verification of security functions), and high (supervision of the smartcard, HSM and signature class).
- The UK withdrew from the Common Criteria in 2019, concluding they are neither necessary nor sufficient, and kept a national scheme for few products. It moved to process schemes: Cyber Essentials, a cheap, basic, validated self-assessment, instead of ISO 27001, which is expensive and largely decorative (almost every large breach happened at a certified firm, because auditors accept what the firm tells them).
- IoT baseline: no default passwords, a vulnerability disclosure policy and a software update mechanism (ETSI EN 303 645).
- Private ratings that scan your Internet-facing estate for unpatched systems and compromise indicators now drive cyber insurance pricing, since insurers no longer get detailed questionnaires answered. They reward real hygiene but can penalise you for deliberately vulnerable training targets in your address space.
- Current note: the UK Product Security and Telecommunications Infrastructure regime (in force April 2024) makes the ETSI baseline mandatory for consumer connectable products sold in the UK.

## Metrics and dynamics of dependability

- Dependability is now a lifetime property, largely a function of the team. Measure two things: reliability growth from testing and fixing, and the flow of vulnerability disclosures.

### Reliability growth

- Hunting a single bug follows a Poisson model, so reliability can grow exponentially. In large complex systems the chance that the t-th test fails falls only as k divided by t, so mean time between failures grows linearly with testing: a million hours of MTBF needs about a million hours of testing. This is the classic argument against complex critical systems that cannot be fully tested before use.
- With independent bugs, k/t is the best possible; it mirrors natural selection, which removes the minimum of unfit genes needed and keeps diversity.
- Consequences: well-tested libraries leave overall failure dominated by new code; test results predict little about a different environment; rarely executed code contributes as much to failure as common code because it is tested less; testers should work in parallel, not in series.
- Mass deployment, crash reporting, nightly regression runs and cloud monitoring now make large-scale testing possible, but new features add new bugs and attack is asymmetric.
- The attacker's advantage: with a million bugs of very long individual MTBF, a small attacking team that tests for a year finds a few bugs; a defender with a hundred thousand times the effort finds many more, yet the chance of having found the attacker's particular bugs stays small, and the defender's bug reports become a firehose the vendor stops fixing. Thermodynamics favours the attacker.
- Vulnerabilities are correlated in practice (most were once stack overflows, partly tamed by canaries and ASLR), but new classes keep appearing.
- Escapes from the statistical trap: simplicity (small verifiable mechanisms such as mandatory access control and mail guards) and a learning system with monitoring, breach reporting, disclosure and rapid patching.
- Assurance growth in fielded products (from the 2nd edition): track the rate known bug types are found, reported and fixed, and the share of users who patch promptly, to estimate exposure to attackers who reverse your patches.

### Security testing, formal methods and checking the checkers (from the 2nd edition)

- White-box security testing: first look for architectural flaws (guessable or long-lived session identifiers, injection paths, gaps between policy assumptions), then implementation flaws (buffer and integer overflows, with fuzzers), then less common ones (weak keys and random number generators, API manipulation and race conditions between components of different trust).
- Formal methods help where intuition fails, notably protocols, and are required at high evaluation levels, which confines those levels to small products. Proofs can contain errors or prove the wrong thing; many algorithms and protocols proven secure were broken because an assumption was unrealistic or became so.
- Who checks the checkers? Seed known faults: if testers find 70 of 100 seeded bugs plus 70 others, expect about 30 unknown bugs to remain (reality is usually worse). Overlap between different reviewers' findings gives a similar estimate. Rewriting code without regression tests brings back about a fifth of old bugs.

### Hostile review

- Friendly reviews by people who want the system to pass are close to worthless; review by people seriously trying to break it is what counts. That is why vendor-paid evaluations by competing labs, and audits by the firm's own auditors, fail; almost every major fraud had a big-name auditor.
- Motivate attackers with money or honour: IV&V contractors paid per bug; rival labs attacking each other's nuclear command designs; IBM's two crypto teams breaking each other's work; Google Project Zero's 90-day disclosure deadline, which gets nearly all reported bugs fixed; academics, who earn reputations by breaking things.
- Bug bounties are now the standard way to buy hostile review, and their size is itself a security metric.

### Free and open-source software

- The tradition favours openness: Kerckhoffs required that security depend only on the key; Victorian locksmiths argued burglars already knew the tricks.
- For openness: agile development suits it; bugs often lie in the platform or compiler you depend on, so you need to see and fix them; many eyes find bugs; backdoors are harder to hide; confidence improves.
- Against: attackers read the code too; volunteers prefer writing code to hunting bugs and look at interesting parts while paid attackers look at boring drivers; serious bugs lurk for years (a PGP bug allowed a hidden extra escrow key).
- Under the standard reliability model openness helps attack and defence equally, so the answer depends on how the application departs from that model; correlated bugs (as found in OpenBSD) favour openness. Security meets Raymond's criteria for open development: shared engineering knowledge, failure sensitivity, need for peer review, cooperative bug-hunting by users, and network effects.
- Governments disclose less because their incentives are budgets and avoiding embarrassment, though defence now uses open projects such as SELinux.
- Open design is neither necessary nor sufficient. The first-order question is how much capable effort went into checking and whether findings were reported. Run a generous bug bounty, and have engineers active in the open-source communities your business depends on.
- Semi-open design (from the 2nd edition): when full openness is impossible, publish the architecture but not every detail, or build proprietary parts on an open or widely scrutinised platform, so that in a dispute the public vulnerability and patch history can stand in for expert code review.
- Current note: open-source dependencies are now a supply-chain risk in their own right (the 2024 xz-utils backdoor); generate an SBOM, fund or support critical upstream projects, and verify provenance of what you build on.

### Process assurance

- Emphasis has shifted from testing the product to judging who built it and how. Programmers and organisations differ by an order of magnitude in bug rates.
- Culture decides quality: leadership by engineers versus finance staff (Boeing), morale collapse under bureaucrats, the best people leaving stagnant firms, forced ranking that rewards politics over code. A mission statement nobody believes does not help.
- ISO 9001 documents processes but often swaps chaos for bureaucratic chaos; the capability maturity model is better but cannot be certified cleanly. Government certifiers drift to box-ticking; private schemes drift to cartels or races to the bottom; audit firms industrialise either. You usually need to be an expert yourself to tell good suppliers apart, and good small firms do best selling to discriminating buyers.
- Products age like milk or wine: reliability often improves, plateaus, then decays as code becomes too complex (senescence) unless the owner keeps refactoring. Measure rather than assume.
- Measurement data is asymmetric: platform vendors hold rich failure data and release little; healthcare hides harm; regulators should force transparency where public interest demands it, as with post-market surveillance for medical devices.

## The entanglement of safety and security

- Safety regulation is shifting from one-time pre-market testing to keeping products safe and secure across years of patches. Safety engineering is fragmented by sector; security is more unified; each must learn from the other.
- Security regulators pursue several goals (raise attacker costs, cut defence costs, reduce impact, let insurers price risk, reduce social vulnerability); safety regulators focus on death and injury, weighted by public concern.
- People fear hostile risk far more than random risk: a regulator that tolerated pumps killing thousands through bad usability ordered hospitals off a pump model once researchers showed it could be reprogrammed over Wi-Fi, and a pacemaker firmware recall followed a hacking report. A one-in-a-million accident offers no comfort if an attacker can trigger it on demand.
- The EU medical device rules now require development following a lifecycle with risk management including information security, and protection against unauthorised access.

### Cars

- Road safety is a long success story built on crash testing, recalls, crumple zones, seat belts, airbags, driver rules and road design; safety engineering mitigates consequences, not only probability.
- Assistance features (anti-lock braking, emergency brake assist, automatic emergency braking, lane keeping, adaptive cruise) get progressively harder to test because they infer intent or interpret the scene with machine vision. Partial autonomy invites inattention, and vendor safety statistics have been disputed once full data was obtained.
- Insurers' claims data is a good independent signal; it eased fears about automatic braking.
- Security entered car regulation through remote takeovers (the Jeep hack), adversarial machine learning and new threats such as abduction via a hailed car. Dieselgate added the vendor itself to the threat model.
- Current note: UN Regulations 155 (cybersecurity management) and 156 (software updates) now apply to new vehicles in the UNECE markets, and ISO/SAE 21434 was published in 2021.

### Modernising regulation

- Lessons from studying medical devices, cars and electricity distribution: usability is central; security must protect vulnerable users against capable remote attackers; embedding security thinking in standards bodies, regulators and test labs used to physical safety checks will take decades.
- Recommendations: vendors must be able to patch (self-certified for the CE mark), product liability should extend to services, vulnerabilities and breaches should be reported to all relevant stakeholders, accident data should reach investigators, a central security engineering agency should advise regulators, safety standards should require a secure development lifecycle, and regulators should assure whole systems, not products.

## Sustainability

- Products are no longer static. Phones lose patches within a couple of years because makers and carriers do not coordinate; cars last fifteen years or more and change hands across countries. The embedded carbon of a new car roughly equals its lifetime fuel, so scrapping cars early because their software is unsupported is environmentally unacceptable; electric vehicles only pay off if they last as long as the existing fleet.
- Right-to-repair campaigners, consumer groups and green parties pushed back on short-lived smart devices that become bricks when the vendor shuts its server, on "security" mechanisms used to block repair, and on planned obsolescence (the lightbulb cartel; a phone maker fined for slowing older handsets).
- Unpatchable devices with default passwords powered the Mirai botnet.

### The Sale of Goods Directive

- From 2021, sellers of goods with digital elements in the EU must keep that software, its connected services and companion apps updated for at least two years and longer where a consumer would reasonably expect it, with security updates possibly expected beyond the liability period. Spare parts rules for durables suggest ten years; roadworthiness tests may require current software in cars.
- Current note: the EU Cyber Resilience Act (Regulation 2024/2847) requires manufacturers of products with digital elements to handle vulnerabilities and supply security updates for a declared support period, normally at least five years, with most obligations applying from December 2027; the revised EU Product Liability Directive (2024) treats software as a product.

### Research and engineering directions

- Moore's law is ending; we can no longer treat computers as disposable and leave the mess behind. Expect to clean up side channels from deep pipelines, technical debt in bloated software and entrenched monopolies.
- Long-lived devices break when embedded root certificates expire, because clients must be updated; meanwhile shorter certificate lifetimes force frequent updates.
- Long-lived infrastructure (plants, substations, buildings) chooses between ultra-stable long-term platforms and cloud-managed systems; the latter give many contractors remote access to engineering data across many countries.
- Compilers can silently remove constant-time code and key zeroisation because they see no functional effect; express security intent explicitly (annotations, intrinsics, or audited library primitives) and test that it survives optimisation.
- Build learning systems for cars and medical devices: mandatory collection of what the system sensed, decided and why; data access for accident investigators and insurers; a patch cycle that fixes a fatal pattern (such as a pedestrian detector that only looks near crossings) across the fleet.
- Competition law needs rethinking as tech dominance becomes durable.
- Research problems include assurance for ecosystems of cars, cloud services and apps; reconciling safety and security standards; security usability standards for developer tools (retiring libraries that default to ECB as MD5 and SHA-1 were retired); and continuous testing of machine-learning systems, which absorb bias from training data.
- Current note: the CA/Browser Forum has agreed to shrink maximum public TLS certificate lifetimes in stages over the coming years; any device that pins roots or cannot update its trust store will fail sooner.

## Related

- `../SecureSystemsDevelopment/secureSystemsDevelopment.md` — threat modelling, SDL, DevSecOps, the vulnerability cycle and incident response.
- `../SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — eIDAS signatures, evidence and data-protection regulation.
- `../BeyondComputerSaysNo/beyondComputerSaysNo.md` — sustainability and politics as the field's main open problems.
- `../../Fundamentals/Economics/economics.md` — the lemons market, liability shifting and platform incentives.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — usability failures behind safety accidents.
- `../../InDepth/MultilevelSecurity/multilevelSecurity.md` — the Orange Book classes and simple high-assurance guards.
- `../../InDepth/TamperResistance/tamperResistance.md` — FIPS 140 levels and smartcard evaluation.
- `../../InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — API attacks on certified HSMs.
- `../../InDepth/LocksAndAlarms/locksAndAlarms.md` — insurance-lab certification of locks and alarms.
- `../../InDepth/MonitoringAndMetering/monitoringAndMetering.md` — smart meters and their certification.
- `../../InDepth/NewDirections/newDirections.md` — autonomous vehicles and machine-learning safety.
