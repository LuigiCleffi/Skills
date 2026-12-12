---
name: security-surveillance-or-privacy
description: "How state surveillance, lawful access, censorship, digital forensics, evidence rules, privacy and data protection law, and freedom of information shape what a system should collect, keep, encrypt and disclose, covering wiretap and metadata history, contact chaining, bulk data matching, the crypto wars and key escrow, exceptional access and ghost users, export control, the politics of terrorism, content moderation, chain of custody, electronic signatures and burden of proof, GDPR, US sectoral privacy law, breach disclosure, cross-border transfers and data localisation, based on Chapter 26 (Surveillance or Privacy?) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing logging, retention, analytics or location features, answering a lawful-access or data-request process, choosing end-to-end encryption, building moderation or filtering, preparing systems to produce or resist evidence, planning cross-border data storage, writing a privacy notice or legal-basis register, or when the user mentions surveillance, metadata, backdoor, key escrow, warrant, subpoena, GDPR, CCPA, right to be forgotten, data retention, content moderation, Section 230, forensics, chain of custody, e-signature or export control."
---

# Surveillance or Privacy?

Every system that stores personal data is a potential surveillance asset, a potential source of evidence, and a target for regulation in several jurisdictions at once. Design on that assumption: collect and retain only what the product needs, make the content-versus-metadata boundary explicit, never build a secret access path that you would not defend in public, keep records that a hostile expert can verify, and document a legal basis for every use of personal data before anyone asks. Engineers who understand the technology have a duty to say plainly when a technical argument is being used to push a policy it does not support.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Collect and retain only what each feature needs**, because anything you store can be subpoenaed, sold on, or breached.
- **Record a legal basis and retention period for every use of personal data before launch**, and treat pseudonymised data as personal data.
- **Keep content and metadata apart in logs**, dropping paths, query strings, payloads, and precise location unless a feature needs them.
- **Never build an access path you would not defend in public**, and make every key or member change visible to users.
- **Decide deliberately whether the system should produce evidence**; if it must, keep hashed, timestamped records that a hostile expert can verify, otherwise expire data.
- **Keep the forgery risk on the party who chooses the security**, and write a fair dispute procedure before the first fraud.
- **Choose where data lives and who can compel access**, routing lawful requests through one audited intake with minimal disclosure.
- **Do the base-rate arithmetic before shipping any detector of rare bad actors**, and use bulk matches to prioritise investigation, never as proof.

### Red flags

- A request to add an undisclosed access path, a silent key, an extra escrow key or a "lawful intercept" hook not described in public documentation.
- Logs that keep full URLs, query strings, message content or precise location "just in case", with no retention limit.
- A detector of rare bad actors with no base-rate calculation or false-positive budget.
- Personal data processed with no recorded legal basis, or "anonymised" data that is only pseudonymised.
- A legal-basis story that rests on bundled, pre-ticked or mandatory consent.
- Terms or architecture that make the customer liable for transactions they cannot verify (a signing device with no trusted display, the operator's records declared final).
- Evidence or audit records that only the operator can inspect, or forensic exports with no hashing and no custody log.
- Data stored in, or replicated to, a jurisdiction nobody chose deliberately.
- Moderation that deletes evidence irrecoverably, or offers no appeal and no statement of reasons.
- Shipping cryptographic software abroad with nobody having checked export rules.
- A policy argument that leans on "they might use encryption" without saying what operational need is unmet.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| What personal data each feature collects, its legal basis, and its retention period | A data inventory and legal-basis register in the repo; scheduled deletion jobs | Tests that expired records are deleted; review that new fields appear in the register |
| Content versus metadata in logs and analytics | Log schemas that drop query strings, payloads and precise location by default | Log-redaction tests; review of every new log field |
| End-to-end encryption and key visibility | E2E with visible key changes (key transparency or safety numbers); no server-side key copies | Tests that adding a device or member produces a user-visible change; review for hidden escrow |
| How lawful requests are handled | A documented request intake with jurisdiction check, minimal disclosure and an audit trail; a transparency report | Review that no data leaves except through the intake path |
| Whether the system should produce evidence | Append-only, hashed, timestamped records with export tooling; or deliberate expiry | Tests that tampering is detectable; review that a third party could verify an export |
| Where data is stored and who can compel access | Region pinning, EU-held keys where required, transfer records | Infrastructure checks that data stays in approved regions |
| Moderation design and appeals | Statements of reasons, appeal flow, evidence preservation for removed items | Tests of the appeal flow; review of retention for removed material |
| Breach response obligations | Breach-notification runbook with deadlines per jurisdiction | Tabletop exercise review; checks that contact and data-mapping inventories are current |

## The landscape

- Governments now pursue many online goals that pull against each other and against a global network: intelligence, policing, censorship, privacy, safety, competition and election integrity.
- The early utopian belief that the Internet would dissolve authoritarian control has not held. States and large firms learned to use the tools; the move of commerce online built both the collection machinery and a market in personal data to pay for it ("surveillance capitalism", in Zuboff's term).
- 9/11 created the incentive for mass surveillance and weakened opposition to it; the Arab Spring taught autocrats to copy China; COVID-19 reframed the trade-off as privacy against health.
- Expect technology arguments to be used to bamboozle legislators. The UK pre-charge detention case is the pattern: a demand for longer powers was justified by "decryption", when the real bottleneck was forensic capacity and interpreters. Translate claims about crypto into the operational need underneath before accepting them.
- Spending follows fear, not risk. Online crime is about half of all crime yet gets a tiny share of policing resources; a typical government spends far more on intelligence than on cybercrime.
- Treat Europe as the de facto world privacy regulator (and increasingly the safety regulator): designing to EU rules is usually the cheapest single global target.

## Wiretapping and its history

- Rulers have always controlled communications: postal monopolies, black chambers that opened letters, state telegraph monopolies, the ITU to harmonise national rules.
- US law swung from "no physical trespass, no search" (Olmstead, 1928) to "the Fourth Amendment protects people, not places" (Katz, 1967), then Title III, FISA (1978) after Nixon-era abuse, ECPA (1986), and CALEA (1994), which made carriers build networks to be tappable.
- Official wiretap counts understate reality. Unauthorised taps come from carrier collusion, agencies tapping each other's citizens and swapping product, consent loopholes (the subscriber of a payphone, an employer monitoring staff), and stored mail obtained by subpoena instead of warrant.
- Location histories sold by carriers to data brokers ended up with bounty hunters. Any data you sell or share will reach actors you never vetted.
- Use varies hugely: China fuses cameras, face recognition and checkpoints into population control; Italy and the Netherlands tap heavily; the UK cannot use intercept in evidence, so police use room bugs and device exploits instead.
- Automation turns per-target labour costs into one-off capital costs. Once a location database exists, finding every phone present at three crime scenes is a query, not a costly request. Lower marginal cost changes how often a power is used, so judge a capability by what it makes cheap.
- After 9/11 the US Patriot Act widened access to stored records and National Security Letters; warrantless programs followed, and Congress later granted carriers retroactive immunity.

## Metadata, search terms and location

- More policing intelligence has always come from traffic data than from content. Postage stamps helped anonymity; the telegraph, which logged sender, receiver and length, helped surveillance.
- Contact chaining (the "snowball search") expands from a suspect to contacts and contacts of contacts, then matches against watch lists. Tens of thousands of innocent records are processed for each handful of leads. Software analysis counts as interception in UK law but not in US agency practice.
- Bulk US call-record collection cost over $100m and yielded almost nothing usable. Bulk retention in the EU (the Data Retention Directive) was struck down by the European Court of Justice in 2014.
- The content/metadata line blurs online. A URL with a query string carries the search terms; a UK compromise defined traffic data as only what identifies the machine (the URL up to the first slash). Apply the same discipline in your own logs: strip paths, query strings and payloads unless you need them.
- Search histories re-identify people (the AOL release). Google resisted a US government demand for two months of queries and won.
- Cell-level location versus precise triangulation is treated differently across jurisdictions. Fitness and social apps (the Untappd case) leaked the movements of military and intelligence staff. Treat precise, timestamped location as highly sensitive by default.

## Algorithmic processing and data mining

- Matching bulk datasets works when the signal is specific: German investigators found terrorist safe houses by combining odd utility usage with remote rent payments. Police routinely trawl utility data, prescriptions and insurance records where law allows.
- Hunting rare actors (terrorists) with behavioural prediction drowns in false positives because the base rate is tiny. Adding more data does not fix it: a bigger haystack does not help you find the needle, and combining sensors seldom improves false positive and false negative rates together. Do the base-rate arithmetic before you ship any detector of rare bad actors.
- Mail sitting in a provider's store may be reachable with a lower legal threshold than mail in transit, and anything logged can eventually be subpoenaed (from the 2nd edition). Retention is exposure.

## ISPs, communication service providers and the Five Eyes

- Tapping moved from modem racks to pre-installed equipment that forwards selected packets or flow records to a separate network. Small ISPs were historically harder to tap; police often subpoena the wrong records or give wrong timestamps, so the wrong subscriber is tied to an IP address. Keep accurate, time-zoned logs of IP assignment if you are a provider, and expect requests to be malformed.
- Smartphones moved the control point from ISP to service provider: traffic to Gmail or WhatsApp is encrypted, so agencies serve paperwork on the service (Prism) or pass laws compelling any company to help (the UK Investigatory Powers Act).
- Global providers face conflicting orders: a secrecy order in one country versus privacy promises in another. Design for jurisdiction from the start: where data lives, who can be compelled, what you can disclose.
- Rich social data enables sensitive inference (sexual orientation from a handful of likes); the Cambridge Analytica scandal showed political weaponisation at scale.
- The Five Eyes run a worldwide "system of systems" with network effects; others are no less aggressive, just smaller. Signals intelligence is necessary but needs accountability, like an army.
- The equities problem: an agency that does both attack and defence will tend to stockpile vulnerabilities instead of reporting them (Heartbleed was reportedly exploited before disclosure; Bullrun funded deliberate weakening of products). Assume any vulnerability you know about may also be known to an intelligence service.
- Intelligence weaknesses (from the 2nd edition): Cold War economic intelligence badly misjudged the Soviet economy; stand-off technical collection suits bureaucrats and vendors but fails against insurgents; data volumes force local real-time selection; turf wars waste effort.

## The crypto wars

- Backstory: nineteenth-century states banned telegraph ciphers; after 1945 the Five Eyes worked to stop crypto proliferating through covert export licensing and steering buyers to weak or "red-threaded" products. Crypto AG, secretly owned by Western intelligence, sold backdoored machines to dozens of governments for decades. Lesson: a supplier's nationality and ownership are part of your threat model.
- DES's 56-bit key and rumours of a trapdoor deterred foreign adoption; agencies also tried to steer academic crypto research away from practice, which split the crypto and computer security communities.
- Crypto War 1: the Clipper chip (escrowed Skipjack keys) died after Matt Blaze broke its escrow protocol. Later "key recovery" and trusted-third-party schemes had flaws too. Europe's e-signature directive refused compulsory licensing of certification authorities, so signature keys could not be escrowed (escrowing signing keys lets agencies forge, not just read). The truce of 2000 left agencies exploiting naturally occurring bugs during the patch window instead of mandating new ones.
- Neither side's premise held (from the 2nd edition): most deployed crypto provides authentication, which helps police; criminals want inconspicuous communication more than encryption; most privacy violations are insider abuse of authorised access; the police's harder problem is getting usable evidence.
- Engineering lesson: escrow turns a two-party protocol into a three-party one, multiplies design errors and creates a central target. Where recovery is truly needed, prefer simple local mechanisms (a sealed envelope in the commander's safe next to the documents it protects) over a national database.
- Legacy of mandated weak crypto: easily ripped DVDs, stolen cars, broken Bluetooth, cloned door locks. Weak crypto mandated for policy reasons becomes a permanent attack surface.
- Crypto War 2, after Snowden: agencies had taken "crypto enabling" underground, hacked allies' infrastructure, tapped links between Google's data centres, and lied to legislators. Providers responded by encrypting internal links and deploying end-to-end messaging; policy turned to jurisdiction and data localisation.
- New escrow forms: compelled "ghost users" silently added to a conversation. "Keys Under Doormats" showed that mandating access to data repeats every problem of key escrow, now with more dependence on the Internet and more interacting systems. Mandated access would forbid forward secrecy, authenticated encryption and strict transport security, and the intercept systems themselves become targets (a state actor broke into Google's lawful-intercept system to learn who was under suspicion).
- The ghost-user proposal works only where users cannot see who holds keys in a conversation; that is a bug that key transparency fixes. Leaked agency tools (EternalBlue, reused in NotPetya and ransomware) show that agencies cannot keep exceptional access secret.
- The FBI versus Apple dispute over the San Bernardino iPhone ended when the FBI bought a commercial exploit.
- Current note: key transparency logs and the Messaging Layer Security protocol (RFC 9420, 2023) make silent key insertion detectable; design group messaging so that every member's key change is visible and auditable.

## Export control

- Wassenaar and the EU dual-use regulation control cryptographic products; cryptanalytic products fall under military controls. Since the late 1990s controls cover intangibles such as software and scripts, so many researchers and small firms break the law without knowing it.
- Open general export licences exist and public-domain publication is often exempt; know which applies before you ship crypto across borders.
- The Syria case: bulk surveillance kit sold to an abusive regime through intermediaries showed export control used to protect agencies' access rather than human rights. Policy laundering (pushing an unpopular national rule through an international body, then claiming hands are tied) is common.

## Terrorism and the politics of fear

- Political violence has declined since the Cold War ended removed sponsors and money. Insurgencies persist where they can be financed, so cutting funding is a lever.
- Fear distorts risk: the affect heuristic makes people ignore probabilities; extra road deaths after 9/11, from people driving instead of flying, likely exceeded the attack's toll. Mortality salience makes people cling harder to their group's norms and punish outsiders.
- Cyber-terrorism has not happened at scale because it lacks emotional impact; media coverage scales with bodies, and attacks by Muslims receive far more coverage than others.
- Public-choice economics: officials and politicians follow personal incentives (empire, re-election), so security budgets flow to showy projects (a £20bn ID card scheme) rather than effective ones. The press and recommender algorithms amplify fear because fear sells.
- Mature democracies learn: leaders who refuse to use terror as a prop tend to do better. COVID-19 exposed the cost of overspending on counter-terror theatre instead of pandemic preparedness, the top item on the risk register.
- Engineering transfer: when a stakeholder justifies a control by a dread scenario, ask for the base rate, the expected loss, and what the money would buy elsewhere.

## Censorship and content moderation

- Censorship has two faces: state censorship and platform filtering. Speech used to be scarce and censors silenced speakers; now attention is scarce and censors flood channels.
- China's model works at three levels: perimeter (IP blocking, DNS poisoning, keyword-based connection resets, blocking Tor, VPNs and encrypted server-name indication), application (banning foreign services and promoting compliant domestic ones), and social (paid and volunteer commenters, social credit, camera networks with face recognition, mass internment in Xinjiang).
- Russia relies on trolls and "digital sovereignty" laws; the Arab Spring's lesson to autocrats was to copy China.
- Democracies vary: Germany fines large platforms that miss 24-hour takedowns of illegal hate speech, proving platforms can act when compelled. Broad bans on violent video delete evidence of atrocities; design moderation pipelines to preserve removed evidence for lawful review.
- The privacy-versus-censorship spectrum: people expect end-to-end chat to be private and broadcast media to be moderated; groups sit in the middle. Decide explicitly where each feature sits.
- Automated filtering rests on human moderators who bear psychological harm, often outsourced to poorer countries. Platforms now act as quasi-judges without due process; provide appeal, transparency reports and consistent rules.
- US Section 230 lets platforms host without publisher liability and moderate freely; carve-outs are growing. Recommender systems optimising for engagement learn to push outrage.
- Countering propaganda works best through education and media literacy (Finland), enforcing existing law on incitement, and keeping material visible so police can watch who reads it. Radicalisation is a search for belonging; exclusion makes it worse.
- Network neutrality (from the 2nd edition): ISPs that also sell voice or TV degrade competing traffic (jitter on VoIP, forged resets against BitTorrent). Filtering built for "moral" reasons is soon reused for commercial ones.
- Current note: the EU Digital Services Act (2022) imposes notice-and-action, statements of reasons, appeals and transparency duties on platforms, and the UK Online Safety Act 2023 adds duties of care; check which applies before designing moderation.

## Forensics

- Volume is the core problem: one raid yields many phones, laptops, wearables and dozens of cloud accounts. Clever techniques exist (camera identification from sensor noise), but money and trained staff are the binding constraint.
- Evidence must be lawfully obtained, with a chain of custody: verified tools, cryptographic hashes of images, full documentation, and handling for privileged or third-party material.
- Mobile kiosks let untrained officers extract phones and harvest cloud tokens ("cloud forensics"), keeping data indefinitely. This impersonates the user and raises fairness and legality problems.
- Arms race: memory-resident malware destroyed evidence when police switched machines off; full-disk encryption makes seizure of a powered-off device useless, so live imaging becomes a judgement call that the defence can attack.
- Seizure harms bystanders; cloud backup now gives citizens seizure-proof copies, while cross-border data needs mutual legal assistance that can take weeks.
- Design question to ask explicitly (from the 2nd edition): should this system produce evidence or avoid producing it? If it must produce evidence, decide what is kept, for how long (at least the civil limitation period), and how it is extracted so a court will accept it. If not, adopt deliberate expiry, as Microsoft did after its antitrust case, or end-to-end encryption so you hold nothing to disclose.

## Admissibility, signatures and burden of proof

- US rules admit computer records kept in the regular course of business unless there is reason to doubt them; other common-law countries are similar. Business-as-usual logging is your strongest evidential asset.
- An email can be writing and a typed name a signature; US ESIGN makes click-wrap binding. Do not over-engineer signatures where intent is what the law asks for.
- EU qualified electronic signatures (eIDAS) shift the forgery risk to the signer: once you accept such a device you may be liable for anything it appears to sign, even though the card has no trusted display and the PC can be compromised. The certified reference verifier itself shipped with impersonation bugs.
- Keep the forgery risk on the relying party (from the 1st edition): with paper cheques the bank bears the loss from a forged signature, so it chooses how carefully to check. Laws or terms that presume a digital signature valid dump risk on customers and remove the operator's incentive to build secure systems, as happened with "phantom withdrawals" from ATMs. Write a fair dispute-resolution procedure into the contract before the first fraud.
- Reliability of evidence (from the 1st edition): opaque formats, nondeterministic systems and courts that confuse fact with inference make technical cases noisy. Court-appointed experts drawn from the developer community may defend the system under examination.

## What goes wrong with evidence

- Never trust evidence from one party's system without letting the other side examine it. In the Munden case the bank refused to open its systems to the defence, its records were excluded, and the false prosecution collapsed. Build systems so that a hostile expert can verify them.
- Operation Ore: thousands of UK homes raided over card numbers that were mostly fraud victims; poor skills, political pressure and fixation on one hypothesis caused lasting harm, including suicides. The US used the same data as intelligence, investigated carefully, and convicted actual abusers. Use bulk data to prioritise investigation, not as proof.
- Courts struggle with probability and with buggy software presented as infallible (the Post Office Horizon case). Defendants often cannot afford to challenge computer evidence.

## Privacy and data protection

- A concentrated interest (firms using personal data) usually beats a diffuse one (individuals), and regulators get starved or captured. The US leaned towards regulating use; the EU (Google Spain, 2014) imposed duties on aggregators, including de-listing outdated results.
- European law grew from 1970s national laws, the OECD guidelines and the Council of Europe convention, into the 1995 Directive and then GDPR (2018). Core rights: access, correction, understanding of processing, objection to onward transfer; stricter rules for health, religion, ethnicity and political data; no transfer to countries without adequate protection.
- National enforcement varied: the UK and Ireland were weak (Ireland hosts most US tech headquarters with a small, quiet regulator); Germany treats privacy as constitutional, even striking down a precautionary profiling of foreign Muslim students.
- GDPR's practical effect on ordinary firms: document every use of personal data and its legal basis in advance, not after a complaint. Consent cannot be coerced or presumed. Real-time ad bidding that broadcasts sensitive inferences to hundreds of bidders is very hard to reconcile with it.
- Lightly pseudonymised data is still personal data if someone can re-identify it; do not rely on your own lack of the auxiliary data.
- US privacy is sectoral: credit reporting, video rental records, driver records, HIPAA for health, the FTC enforcing published privacy policies, state breach-notification laws, and privacy torts.
- Breach economics: notification letters, card reissue and fraud claims make a large breach cost eight figures; repeat breaches drive away customers and hit share prices; CEOs have been fired (Target, Equifax). Breach-disclosure laws have made security a board issue.
- California's CCPA gives rights to deletion, opt-out of sale and portable access, enforceable by the attorney general and partly by private action.
- People say they value privacy yet trade it for small benefits, so privacy-enhancing products struggle commercially (from the 2nd edition); do not count on users choosing privacy if the default is otherwise.
- Current note: CCPA was strengthened by the 2020 CPRA ballot measure, which created a dedicated California privacy agency; many other US states have since passed comprehensive privacy laws.

## Cross-border transfers and fragmentation

- Safe Harbour (2000) was struck down in 2015 (Schrems I) because US law gives agencies unchecked access to foreigners' data; Privacy Shield was struck down in 2020 (Schrems II). Standard contractual clauses survive only if the destination offers adequate protection in practice, and consent forced on consumers does not cure that.
- Data localisation is spreading (Russia, China, India for some data, African financial data). Better-informed firms plan to process European data in Europe under European control.
- Data protection is a growing enforcement lever against manipulative marketing and political micro-targeting (the UK fine against Facebook over Cambridge Analytica; the US FTC's $5bn penalty).
- Current note: the EU-US Data Privacy Framework (adequacy decision, July 2023) currently permits transfers to certified US firms, but it relies on the same US surveillance law challenged before; keep a fallback (EU-hosted processing or encryption with keys held in the EU).

## Freedom of information

- Information flows from the weak to the powerful; freedom-of-information laws push some of it back. Publishing tax returns (Iceland, some Swiss cantons) reduces evasion. Brin argues pervasive cameras will exist, so the question is who gets to watch.
- Transparency collides with rehabilitation: spent convictions should drop out of search results even if archives keep them. Public sex-offender registers led to vigilante violence. Granular crime statistics can identify victims. Apply inference controls before publishing open data.

## Other public-sector issues (from the 1st edition)

- Many things blocked "for security or privacy reasons" are really demand suppression (making appointments hard to book rations scarce services). Find the real concern before proposing a technical fix.
- Protection mechanisms can discriminate: biometrics fail more often for the elderly and manual workers; anti-scraping measures lock out blind users; fraud detectors profile ethnic groups. Design for the people who will actually use the system.
- Elections are the foundation of democracy: do not let intelligence agencies design or audit voting systems, and watch vendor concentration.

## Related

- `../SecureSystemsDevelopment/secureSystemsDevelopment.md` — threat modelling, incident response and breach-notification planning.
- `../AssuranceAndSustainability/assuranceAndSustainability.md` — certification games, eIDAS signature devices and regulation of safety and security.
- `../BeyondComputerSaysNo/beyondComputerSaysNo.md` — security as a relationship of power and the engineer's role in policy debate.
- `../../Fundamentals/Economics/economics.md` — concentrated versus diffuse interests, externalities and breach economics.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — the affect heuristic and risk misperception.
- `../../Fundamentals/Cryptography/cryptography.md` — forward secrecy and authenticated encryption that exceptional access would undermine.
- `../../InDepth/InferenceControl/inferenceControl.md` — re-identification, search-log releases and safe publication of statistics.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — phantom withdrawals, the Munden case and liability shifting.
- `../../InDepth/Phones/phones.md` — call data records, location data and lawful intercept in telecoms.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — traffic analysis, censorship circumvention and network monitoring.
- `../../InDepth/ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — contact chaining, signals intelligence and information operations.
- `../../InDepth/CopyrightAndDRM/copyrightAndDRM.md` — copyright filtering and platform liability.
