---
name: security-new-directions
description: "Security at the boundary between machines and human society: drones and self-driving cars (automation levels, human takeover, vehicle hacking), attacks on machine-learning systems (poisoning, adversarial examples, model extraction, training-data leakage, denial of service) and ML's social harms, privacy-enhancing technologies and operational security for at-risk users (anonymity, mixes, Tor, crypto phones, whistleblowing, forensics), web application and social-network abuse, and election security (voting machines, software independence, risk-limiting audits, end-to-end verifiable tallying), based on Chapter 25 (New Directions?) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when building or reviewing ML features, driver-assistance or autonomy software, anonymity or secure-messaging tools, products for journalists, activists or other at-risk users, social or search platforms, or voting and election systems, or when the user mentions adversarial examples, data poisoning, model stealing, membership inference, CAN bus, Tor, SecureDrop, opsec, burner phones, click fraud, voting machines or risk-limiting audits."
---

# New Directions?

Security engineering used to be about taming the complexity of technology; at the frontier it now collides with the complexity of human society. Self-driving cars struggle with other drivers, not with empty roads; machine learning finds false patterns as readily as real ones and gets gamed the moment it makes decisions; privacy leaks through social structure however well content is encrypted; and elections fail through registration, money, propaganda, and losers' refusal to accept results as much as through vote counting. Treat these systems end to end, including the people, incentives, and politics around them, and assume every data-driven decision will be gamed.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Give humans several seconds to take back control and stop safely when they do not**, and name automation features for what they actually do.
- **Back every safety-relevant model with an independent sensor or rule**, or a tripwire that drops to a safe mode, so no single misclassification causes harm.
- **Treat every data source a model learns from or reads as attacker-controlled**, guarding training and feedback against poisoning and validating retrieved content before it can trigger actions.
- **Assume a queryable model can be copied and can leak its training data**, so rate-limit and monitor queries and consider differential privacy for personal data.
- **Authenticate and segment the components of a vehicle or fleet**, so one compromised unit or backend cannot command safety functions everywhere.
- **Start privacy tools for at-risk users from their concrete threat model**, preferring widely used tools, separate identifiers per contact, forward secrecy and minimal metadata, plus training and support.
- **Never compute public search or recommendations from private data**, since inferences through the public surface leak what users chose to hide.
- **Make election outcomes software independent**, keeping voter-verified paper in per-box bundles and planning a risk-limiting audit of what was actually counted.

### Red flags

- An automation feature that hands control back to a human with less than several seconds' warning, or is marketed with words implying more autonomy than it has.
- A safety function disabled because its false alarms were annoying.
- In-vehicle or industrial buses that trust every node, or a fleet backend that can command every device with no separation.
- A model that learns online from user feedback with no poisoning controls, or a single ML component whose misclassification causes harm with no independent check.
- Publicly queryable models trained on personal data with no extraction or membership-inference assessment.
- LLM features where retrieved content or tool output can trigger actions without validation.
- ML used for social prediction (hiring, policing, bail, child risk) without validated outcome data and a legal basis.
- Privacy tools recommended without asking how common they are locally, or a single identifier reused across many sensitive contacts.
- Security advice for at-risk users that is long on tools and short on threat model, training, and support.
- Public search or recommendations computed from private data.
- Voting or counting systems without a voter-verified paper record and a planned risk-limiting audit.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Human-machine handover in automated control | Explicit automation level, safe stop when the human does not respond, honest feature naming | Tests time takeovers and confirm safe-stop behaviour; review of user-facing labels |
| Trust between vehicle or device components | Segmented buses, message authentication on critical frames, gateway filtering | Fuzzing and flooding tests on each bus; review that infotainment cannot reach safety units |
| ML training data integrity | Provenance, outlier and feedback-abuse detection, frozen evaluation sets | Poisoning tests with injected labels; drift and abuse monitoring |
| ML inference robustness | Independent sensors or rules backing each model; tripwire detectors with safe mode | Adversarial-example and resource-exhaustion tests; red-team review |
| Model confidentiality and privacy | Rate limits and query monitoring; differential privacy for sensitive training data | Extraction and membership-inference tests |
| LLM tool use | Treat model inputs as untrusted; allow-list actions; human confirmation for side effects | Prompt-injection test suite covering retrieved documents and tool outputs |
| At-risk user features | Forward secrecy, disappearing messages, per-contact identifiers, minimal metadata | Review of server-side metadata and logs; usability tests with target users |
| Social and search privacy | Public queries never use private fields; privacy-preserving defaults; scoped third-party access | Inference tests that try to recover private attributes through search |
| Election or ballot systems | Voter-verified paper, bundles per box, published audit procedure, software independence | Mock risk-limiting audits; independent source review and penetration test |

## Autonomous and remotely piloted vehicles

- Cost and mass of inertial navigation, head-up display, and satellite navigation fell by orders of magnitude into a phone; that drove assistive autonomy at sea, in the air, and on land.

### Drones

- Military drones evolved from cruise missiles with terrain matching, through reconnaissance and decoy UAVs, to armed long-endurance aircraft and rucksack drones. Cheap consumer quadcopters now serve photography, and also smuggling into prisons and improvised weapons. Expect hobby-grade autonomy in hostile hands.

### Self-driving cars

- Military losses to roadside bombs motivated the DARPA challenges that bootstrapped autonomy research; the winning vehicle combined dozens of loosely coupled processes and machine learning, tuned to maximise distance between safety-driver takeovers.
- Assistance features arrived one by one (anti-lock brakes, adaptive cruise control, emergency braking, lane keeping); each takes years to tune, and combining a dozen into an autopilot is hard.
- The core difficulty is other road users: automation cannot read intentions, so emergency braking fires on a car that is about to turn off, and false-alarm rates vary widely between products.
- In the 2018 Uber fatality the vision system kept reclassifying a pedestrian pushing a bicycle, did not treat her as a pedestrian outside a crossing, the emergency braking had been disabled because its false alarms were annoying, and the safety driver was not watching. Disabling a safety layer to reduce nuisance is a classic error.
- Humans need several seconds to regain situational awareness after an automation failure; airline crews take around eight seconds. Do not design for instant human takeover.

### Levels and limits of automation

- Know the SAE levels: driver assistance, partial automation (human monitors at all times), conditional automation (human must take over on request), high automation in limited conditions (stops safely without a human), and full automation.
- Mass-market cars offer only levels one and two; words like "autopilot" and "autonomous" lead users to behave as if at level four. A crash can occur when the car is at level two and the human behaves as if it were level three. Remote supervisors watching many vehicles lack the sensory immersion and bandwidth to intervene in time.
- Full automation may need something close to general intelligence: urban delivery judgement calls, tacit negotiation with oncoming drivers, police hand signals, crowds of cyclists, processions.
- Known level-two weaknesses: stationary vehicles, road edges, small roundabouts, rough surfaces, and roadworks where old lane markings remain visible. Shadow-mode prediction can gather vast training data.
- Safety gains are contested because of three effects: risk compensation (people take more risks when they feel safer), affordances that invite inattention, and marketing that overstates capability. Name features for what they do.

### How to hack a vehicle

- Vehicle security started with tachographs, speed limiters, and remote keyless entry, and moved to protecting engine tuning that is gated by software.
- The CAN bus lacks strong authentication, so compromising one unit such as the radio can reach locks and brakes; a remote exploit over a cellular link forced a recall of over a million vehicles at a cost above a billion dollars, which finally got the industry's attention.
- The hacking community spans tuners, independent garages, farmers seeking repair rights, safety and open-source advocates, spies, and thieves; theft remains the main threat, and infotainment units leak previous drivers' data.
- Worst case: a fleet-wide exploit causing many simultaneous crashes. A single node that floods the CAN bus can disable a powertrain bus at speed. Patching is expensive because a car integrates dozens of units from many suppliers.
- Attack the backend, not just the car: a fleet's central server was compromised by a researcher who could have commanded every car; a handcart of phones created a phantom traffic jam in a navigation service. Cloud dependencies widen the attack surface.
- Physical and social attacks: pedestrians may exploit cars that always yield; companies may lobby to extend drivers' hours once trucks partly drive themselves; robotaxis raise safeguarding questions that taxi licensing currently handles; liability shifts from driver negligence to product liability, giving makers an incentive to undercount assisted-driving crashes.
- Machine-vision systems can be fooled by projected or painted images, just as humans are confused by unusual scenes.
- Current note: UNECE regulations R155 (cybersecurity management) and R156 (software updates) became mandatory for new vehicle types in many markets from 2022 and for all new vehicles from 2024; ISO/SAE 21434 is the matching engineering standard.

## AI and machine learning

- The meaning of AI has shifted from chess and the Turing test, through rule-based systems, to learning from examples. Early ML (logistic regression, SVMs, Bayesian classifiers) drove spam filtering, fraud detection, and search, where adversarial optimisation already raged. One search leader avoided ML for years because it was hard to see which input drove which result, and hard to patch quickly against a specific abuse; explainability and quick patching are security properties.
- Deep neural networks took off from 2011 to 2016, culminating in superhuman Go play, and brought hype alongside real progress.

### ML and security

- ML has long been used for malware detection (evaded by polymorphism), payment fraud, and spam filtering. Spammers poisoned feedback by marking their own spam as not spam from accounts they controlled. Fraudsters exploit weak points in a value chain, such as buying a low-risk ticket and changing it to a high-risk destination after checks. Small word changes beat early linear spam classifiers.

### Attacks on ML systems

- Poisoning: corrupt training data, especially for models that keep learning online; a chatbot trained on live social media was taught abuse within a day.
- Integrity at inference: adversarial examples, tiny perturbations that cause confident misclassification. Blind spots are mathematically inevitable in high-dimensional spaces. Physical versions include stickers that change a speed-limit reading and glasses that defeat face recognition. Nonlinear models are not inherently harder to evade than linear ones.
- Confidentiality at inference: query a model and train a copy (model extraction), which works on neural networks, logistic regression, and decision trees. Attacks transfer between models trained on similar data, so black-box access is often enough. Keying models so their blind spots differ is one research defence; Kerckhoffs' principle applies to ML.
- Training-data extraction: large models memorise outliers, so a model trained on medical records can leak them. Do not accept "it is only statistics" as a privacy argument; consider differential privacy for training.
- Denial of service: inputs crafted to maximise processing time, mildly in straight-through vision pipelines and by orders of magnitude in complex NLP pipelines that hit exception paths.
- Combined attacks: advertisers can use adversarial content against perceptual ad blockers, either to evade them or to make them block legitimate content.
- Defend systemically: input sanitisation, penetration testing, disclosure, and update processes for ML components just as for web services. Learn from two decades of ML in fraud, spam, and intrusion detection; ML has largely failed at network intrusion detection because of scarce training data, evaluation difficulty, high cost of errors, and inability to handle novel attacks.
- Design options when adversarial inputs are likely:
  - Detune the classifier so it is harder to spoof, and back it with independent sensors (radar, ultrasonics) so no single model is critical.
  - Or make one component deliberately sensitive as a tripwire: when it fires, switch to a safe mode such as limp-home or stop and wait for a human. Build in continuous self-questioning about whether the system is under attack; taboo activations in a network can serve as attack detectors.
- Once ML blurs the boundary between code and data, every data source becomes an attack surface and people will game it.
- Current note: Prompt injection against LLM-based systems is the same code-and-data confusion at larger scale; treat any text the model reads (web pages, documents, tool outputs) as untrusted input and limit what the model's outputs can trigger. The OWASP Top 10 for LLM Applications and the EU AI Act (2024) are current references.

### ML and society

- Corporations are already immortal, intelligent, non-conscious actors with a record of misbehaviour, and they own the most powerful models; ML platforms concentrate power and become infrastructure for many downstream firms.
- Prejudice: language models absorb gender and racial bias from training data and propagate it through every product built on them.
- Redlining by proxy: data-mined decision systems can discriminate illegally, and opaque models are hard to defend in court or to explain under data-protection law.
- Snake oil: many hiring tools claim fairness without the performance data needed to train or validate them; applicants game them with hidden keywords. Demand transparent mechanisms and independent outcome metrics. A substantial share of AI startups use little real ML.
- Sort ML claims into three classes: perception (real progress, near skilled-human level), judgement such as spam, hate speech, and recommendations (some progress, heavy human input, contested edge cases), and social prediction such as job performance, school outcomes, and future crime (no real progress; simple regressions on a few variables do as well). Be most sceptical of the third.
- Apply existing ethics, law, and professional wisdom from statistics on personal records first. Predicting which children will offend stigmatises them; predictive policing and risk scores in bail and sentencing entrench bias and give cover to populist policy.
- ML strengthens already powerful actors: face recognition in public spaces (some cities have banned police use), de-anonymisation from location and social data, and ML-assisted traffic analysis. The net effect pushes the balance toward surveillance.

## Privacy technologies and operational security

- Social structure leaks: a handful of likes can reveal sexual orientation, and contact metadata reveals networks even when content is encrypted.
- Anonymity serves legitimate needs: anonymous feedback and refereeing, anonymous health tests, incubating political or religious ideas, and opposition research. Privacy and free speech are linked rights; whistleblower law depends on them.
- Deniability was once natural (step outside to talk); electronic communication removes it, and the "electronic village" removes the anonymity that towns once gave.

### Who needs what

- Reason from concrete users with different threats: a missionary contacting converts in a country that executes apostates (cannot tell converts from informers), a child, a therapist moved to video calls, a human-rights worker under intermittent surveillance, an analyst researching a takeover target, a gay man in a country where that is a capital offence, a magistrate running an anti-Mafia hotline with some corrupt staff, a people smuggler coordinating across borders, an investigative journalist courting a major leaker, and a political candidate with careless volunteers.
- They differ in attack intensity (sporadic versus capable and persistent), in incentives (some protect others, some sites do not care about their users), in insider risk (dishonest or careless), in thresholds of failure (proof beyond reasonable doubt versus mere suspicion), and in costs of failure (money, career, life).
- Encryption alone can make you conspicuous: if few people in a country use a given secure messenger, using it marks you. Choose tools by how widely they are used locally, not only by their cryptography.
- Teach understanding, not rituals; for children, education and calm matter more than tools, and peers will soon shape their habits more than parents.
- Burner phones are hard to use correctly.

### Anonymous communications (from the 2nd edition)

- Traffic analysis is usually the opponent's best source, which is why criminals value anonymity more than encryption.
- Dining cryptographers: participants sharing pairwise one-time pads can announce the parity of a secret bit, giving unconditional sender anonymity at high cost in keys and messages.
- Mixes and remailers strip one layer of nested encryption per hop and forward the rest. Use chains of independently operated mixes so that most must collude; pad messages and delay them randomly to resist traffic analysis; use reply blocks for return mail. Beware selective denial of service, where an adversary running some mixes breaks paths through honest ones until you choose a path it controls; operators also face subpoenas and abuse floods.
- Onion routing (Tor) builds a three-hop encrypted circuit for low-latency traffic, anonymity in a crowd that includes naval personnel, porn viewers, and human-rights workers. Its limits:
  - Exit nodes see plaintext; malicious exits harvested embassy webmail passwords. Use end-to-end encryption on top.
  - Content calls home through cookies, scripts, plugins, and licence checks that bypass the proxy.
  - Low latency leaves Tor open to correlation by an adversary who watches both ends or key exchange points; rotate circuits.
  - Users identify themselves through logins and search histories; change pseudonyms often.
  - Page-size fingerprinting identifies sites through encryption; a capable opponent who controls the destination can probe relays to find the circuit and then subpoena the entry ISP.
  - Tor works best for visiting sites that respect privacy, and is usually combined with other tools.
- Phone and VoIP: large encrypted services give safety in numbers, but use a separate username per contact, and remember that the provider's jurisdiction and lawful-access obligations may expose content.
- Email encryption: PGP left key management to users (fingerprints, web of trust, unauthenticated key servers that accepted keys for any address). Usability tests found most motivated users could not encrypt correctly; bury crypto inside products or train and test users. Coercion (legal compulsion to decrypt, or worse) argues for forward secrecy, destroying decryption keys after use so seized keys do not open old traffic.

### Anonymous messaging devices

- Ordinary secure messengers are not enough for people under targeted surveillance: when one member is arrested, the messages on the phone and the traffic pattern expose the rest.
- Crypto phones lock handsets down (no apps, microphone, camera, or GPS; resistant to standard forensic kiosks; a closed network with user IDs instead of numbers). Network effects make one system dominant until enough users are police targets, after which police seize servers or, as with EncroChat, implant malware on every handset and read messages in real time; mass arrests follow. A closed system that concentrates criminals is a single point of failure for all of them.
- Police also exploit encryption: an informer can share his private key with his handler for invisible reporting.

### Social support

- For whistleblowers the hard problem is trust in both directions: is the source genuine, authorised, a provocation, vulnerable; can the story be proved? Who else could have leaked it determines whether you are dealing with anonymity (large anonymity set) or plausible deniability (small set), or neither.
- Meet early in person; supply a separate burner device; assume every known device of a small suspect pool is compromised quickly once a leak publishes.
- Newsroom submission channels (published keys, encrypted messaging numbers, SecureDrop) are hard to use, and outlets rarely explain the hazards, so sources cannot build sensible opsec. Train sources in Tails and Tor if the stakes justify it. Printer tracking dots have unmasked at least one intelligence-agency leaker.
- Most whistleblowers are in an anonymity set of one, exposing fraud and abuse; what they need is social support, and collective disclosure gives courage.
- Therapists must keep the therapeutic environment calm; drip-feed privacy advice rather than front-loading opsec briefings. With children, ignore scaremongering about vanishingly rare stranger abduction and raise capable citizens.
- Activists face covert entry, rootkits, room bugs, and open intimidation. Tradecraft includes tamper telltales, keeping devices on your person, and talking where bugging is hard, while staying within the law and maintaining overt international support. Regimes play a long game, tolerating and watching opposition and holding capabilities in reserve; groups with the best opsec grow fastest.

### Living off the land

- Improvise with what is already widely used. Hide in plain sight on shared platforms that allow user content and encryption (professional networks, code hosting, review sites) even behind national firewalls.
- Model the threat as intermittent: usually no one is watching, but attention can arrive suddenly and with full force. Do not reuse identifiers across contacts, or one informer exposes everyone.
- Match measures to capability and support: a lawful analyst with an IT team can use Tor carefully; a volunteer-run campaign is very hard to secure; isolated individuals face extreme risk with no support.
- Forensics countermeasures: investigators drown in terabytes; a larger haystack hides a needle; repairable damage or physical hiding defeats casual search. Police tools cover mainstream products and lag behind (from the 2nd edition). Hidden encrypted volumes help, but a tool used only by dissidents is incriminating (from the 2nd edition). Systems where users relay each other's requests give everyone plausible deniability (from the 2nd edition).
- Traffic hides best among popular destinations: if everyone calls the clinic, calling the clinic says little.

### Putting it together

- Use widely used messengers for contacts you cannot train, and separate identities per contact.
- Educate children through conversation about scams, not through anonymity tools.
- Compartment record systems and use codenames to limit damage from corrupt insiders.
- Judge colleagues by their discipline with ephemeral messages and device rotation, and trust accordingly.
- Journalists need tradecraft and the skill to teach it under stress, even as newsroom budgets collapse.
- Short-lived, volunteer-staffed, high-stakes organisations such as campaigns are among the hardest to secure.
- Anonymity is complicated both ways: many people are untraceable without trying (shared lines, prepaid phones, poor ISP logs), and determined people eventually slip.

### The end of traditional cover

- Pervasive CCTV, border biometrics, and online passport records exposed an assassination team travelling on borrowed passports; investigators traced an intelligence-agency rendition through phone records; the theft of a national security-clearance database exposed millions; bulk personal datasets are now available to agencies. Covert operations are much harder when nearly everyone is documented. National AI-driven social-control systems raise this further, though ML remains weak at social prediction.

## Web applications and social networks (from the 2nd edition)

- Assume clients are malicious: attackers read page source and scripts, tamper with hidden fields and parameters, bypass client-side validation, and look for injectable queries. Cross-site scripting defeats the same-origin policy; many services on one domain weaken it further.
- Breaches of hosted business data (contact lists, résumé databases) fuel targeted phishing; losing email addresses and business relationships should count as notifiable.
- Marketplaces: reputation is an asset to steal. Fraudsters build a good record then defraud at scale, hijack high-reputation accounts, and steer buyers to fake escrow services.
- Search and advertising: search engines find vulnerable servers and exposed personal data, so search for yourself first. Pay-per-click invites click fraud, impression spam that lowers a rival's click-through rate, arbitrage, and made-for-ads sites, including cloned charity sites that exchange links with real ones.
- Search providers' privacy risks come from insiders and breaches, retention law, and lawful access; anonymised query logs re-identify users unless pseudonyms change often.
- Social networks: access policies become too complex for users; tagging and news feeds broadcast information that was technically visible but socially obscure. Never let public search results depend on private data; the same inference leak recurred across several sites. Third-party apps receive everything a user can see, so "friending" exposes you to all your friends' apps. Defaults favour growth over privacy, leaving users blamed for not switching features off. Phishing using harvested social data is far more effective than generic phishing.

## Elections

- Election history is a co-evolution of reform and manipulation: open voting enabled bribery and intimidation until secret ballots; franchise fights over class and race; redistricting; registration barriers. The weakest point is often not the count.

### Voting machines

- Mechanical lever machines were meant to stop ballot stuffing, but whoever maintained and programmed them controlled outcomes, and wear could disguise tampering.
- Punched cards produced the 2000 Florida dispute, where rejected ballots far exceeded the winning margin. The resulting US funding caused a rush to sell direct-recording electronic machines that security experts did not trust.
- About a quarter of DRE votes in one study contained at least one error relative to voter intent, and many voters did not check review screens. Leaked vendor source showed unlimited voting, voter identification by insiders, and outsider attacks, while the vendor's chief executive openly campaigned for a candidate. Demand voter-verifiable paper records; without them, auditing means reprinting the same total.
- Official state reviews found every DRE system they examined had exploitable design flaws: missing or broken encryption with keys stored beside ciphertext, buffer overflows, SQL injection, tamperable logs, useless physical security, and undocumented back doors. Certifications were withdrawn.
- Optical scan of paper ballots allows hand recounts, but ballot-marking devices that print a human-readable choice alongside a machine-read code can disagree with themselves if hacked; audit what is actually counted. UK pilots of optical counting were slower and error-prone, sent ballots to several adjudicators with unclear results, and ended with a vendor's on-the-spot letter of assurance; observers could not vouch for the results and the UK stayed with hand-counted paper. Postal voting enables party workers to harvest and fill ballots; moving to email or text would automate that abuse.

### Software independence and verifiable tallying

- Require software independence: an undetected bug or change in software must not be able to cause an undetectable change in the outcome. Design for risk-limiting audits, for example by keeping each box's ballots as a separate bundle so challengers can hand-count chosen boxes and expand the sample when margins are close or discrepancies appear.
- Cryptographic voting needs voters to verify their vote was counted while being unable to prove how they voted (receipt-freeness) to prevent vote buying. Homomorphic encryption lets encrypted ballots be tallied without decrypting individual votes, and open tools have been piloted.
- "End-to-end verifiable" overclaims: it covers tallying only. Ballot-marking devices and scanners still lack trustworthy interfaces; registration, poll books, aggregation, and announcement remain attackable; phone voting apps add coercion, vote buying, and malware, and one evaluated app had dozens of flaws.

### Why electronic elections are hard

- Emission attacks let an observer outside a polling place see votes on one vendor's machines, leading a court to decertify them.
- Abuses worldwide include censoring and DDoSing opposition sites, bogus charges, violence, falsified totals, rigged ID-card reissue to disenfranchise groups, and laws stripping citizenship. Registration abuses disenfranchised more Florida voters in 2000 than disputed ballots did. Making voting depend on owning a computer biases the electorate, and overly complex ballots disenfranchise the less educated.
- Social media ad auctions price by engagement, so inflammatory ads are cheaper (extremism bias); targeted political ads fragment discourse. Extending broadcast political-ad bans to online platforms is one proposed remedy. Campaign finance limits erode when fines are trivial.
- Election software is a pathological project: immovable deadlines, regional variation, lost know-how between cycles, updates that break things (an operating-system update once made a machine highlight the previous voter's choice), unsupported hardware, and high stress.
- Politics dominates: winners do not want to investigate, the losing side is the real customer, incumbents write the rules and buy the machines, and no mechanism can substitute for a consensus to accept defeat.

## Research directions

- How to split work between people and automation: human control with extensive automation suits flight control, but scaling human oversight to millions of content decisions a second, and governing it, is unsolved. Favour intelligence augmentation over replacement.
- How security and other emergent properties evolve in socio-technical systems with billions of users, where developers hold far more power than users and markets and regulation each fall short.

## Related

- `../ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — multisensor fusion, IED-driven autonomy research, and attacks on elections.
- `../CopyrightAndDRM/copyrightAndDRM.md` — game cheating, printer tracking dots, and content recognition.
- `../InferenceControl/inferenceControl.md` — differential privacy and de-anonymisation of social and location data.
- `../Phones/phones.md` — burner phones, mobile interception, and SIM security.
- `../NetworkAttackAndDefence/networkAttackAndDefence.md` — Tor, intrusion detection, and why ML struggles there.
- `../SideChannels/sideChannels.md` — Tempest attacks on voting machines.
- `../MonitoringAndMetering/monitoringAndMetering.md` — tachographs, speed limiters, and vehicle telematics.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — risk compensation, affordances, and why PGP was unusable.
- `../../Fundamentals/Cryptography/cryptography.md` — blind signatures, homomorphic encryption, and forward secrecy.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — surveillance law, forensics, and the policy context for privacy tools.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — safety assurance for automated driving.
