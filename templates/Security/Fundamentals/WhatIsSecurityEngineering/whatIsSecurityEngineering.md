---
name: security-what-is-security-engineering
description: "What security engineering is and how to frame a protection problem: the policy, mechanism, assurance and incentive framework, security theatre versus effective controls, lessons from banks, military bases, hospitals and homes, and precise vocabulary (system, principal, group versus role, identity, trusted versus trustworthy, secrecy, confidentiality, privacy, anonymity, metadata, authenticity, integrity, hack, vulnerability, security policy, security target, protection profile, and the safety terms beside them), based on Chapter 1 (What Is Security Engineering?) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when starting a threat model or security requirements, writing a security policy for a feature, deciding what 'secure' means for a system, reviewing whether a control is real or theatre, untangling 'trusted', 'identity' or 'privacy' in a spec, or when the user mentions security engineering, security policy, threat model scope, CIA, trust, principals, or safety and security together."
---

# What Is Security Engineering?

Security engineering builds systems that stay dependable in the face of malice, error, or mischance. Ordinary systems engineering covers error and mischance; malice adds an adaptive opponent who studies your system for the gaps you did not anticipate. Before choosing any mechanism, make the protection goals explicit: what is protected, for whom, against whom, how much reliance each mechanism deserves, and whether the people who run it have reasons to do their job. Many systems fail not because a mechanism broke but because the designers protected the wrong thing, or protected the right thing in the wrong way.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Write the security policy before picking mechanisms**: state in a sentence or two what is protected, for whom, against whom, and what must never happen.
- **Check every control on four axes**, the policy it serves, the mechanism, how much assurance it earns, and who is motivated to keep it working; drop controls that fail any axis.
- **Choose controls by the attacks they stop**, not by how visible they are, and close the soft targets that visible measures leave open.
- **Scope the threat model to the whole socio-technical system**, including staff, users, customers and support processes, not just the product and its platform.
- **Minimise the trusted components**, then make the remainder trustworthy, and record what breaks if each trusted part misbehaves.
- **Model roles, groups and identities separately**, so access follows the function a person currently holds and two names are linked only when they truly denote one principal.
- **Protect metadata and traffic data as well as content**, and justify any anonymisation against re-identification from a few attributes.
- **Plan fallbacks and maintenance for the product's real lifetime**, choosing toolchains you can still patch years later and keeping a standby path when network or cloud services fail.

### Red flags

- A requirement says "make it secure" with no stated policy, assets, opponents or failure consequences.
- A control is justified by how it looks to customers, auditors or the press rather than by the attacks it stops.
- The threat model stops at the component or platform and leaves out staff, users, customers, support desks and phone shops.
- "Trusted" appears in a design without saying what fails if that component misbehaves.
- "Identity" or "user ID" is used where the design needs to tie two roles to the same person, or vice versa.
- A group is used to model a role (or the reverse), so access persists after someone hands the role over.
- Encrypted content is treated as private while traffic data, logs and metadata flow freely.
- Data is called anonymised because names were removed or encrypted.
- A convenience change removes a user action (button press, confirmation) without asking which security property that action provided.
- No fallback for network or cloud failure in a system whose physical-world equivalent has one.
- Software for a long-lived product is built on a stack nobody expects to patch for a decade or more.
- Insider controls (dual authorisation, separation of duties, mandatory leave, anomaly alarms) are missing where staff can move value.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| The security policy for the feature, in one or two sentences | Controls that map to each clause of the policy | Each clause has a test or review check; no control without a clause |
| Which system level (component to whole socio-technical system) is in scope | Threat model and controls covering staff, users and support processes at that level | Review confirms human and operational paths are modelled, not only code |
| Which components are trusted, and why | Minimise the trusted set; isolate and log trusted components | Tests show a failure in an untrusted component cannot break the policy |
| Whether metadata is sensitive | Minimise, protect and set retention for logs, traffic data and analytics | Review checks metadata flows and retention, not only payload encryption |
| Anonymisation claims for shared data | Use a method justified against re-identification, not name removal | Re-identification test with quasi-identifiers before release |
| Support lifetime of shipped software | Choose maintainable toolchains and dependencies; plan updates | Release checklist confirms the update path and support period |
| Insider controls for money or sensitive actions | Dual control, separation of duties, anomaly alerts, audit trails | Tests prove one insider cannot complete the action alone |

## What the discipline requires

- Treat security as cross-disciplinary. A real design draws on cryptography, computer security, hardware, economics, applied psychology, organisational practice, and law, not only on code.
- Think adversarially. Study attacks that worked in the past, from their first move to their outcome, the way a chess player studies openings. Most new attacks are variations on old ones.
- Remember that requirements differ by system. A given system typically needs some mix of user authentication, transaction integrity and accountability, fault tolerance, message secrecy, and covertness. Do not import another system's priorities without checking they fit.
- Note the asymmetry: functional requirements say what must happen ("John can read this file"); security requirements also say what must never happen ("this foreign government cannot read it"). Negative requirements are harder to specify, test, and assure.
- Treat safety and security as one problem wherever software controls physical things (cars, medical devices, industrial plant). Hostile action lowers the public's tolerance for risk, so a device found both unsafe and hackable is far more likely to be recalled.
- Even a perception that a system is weaker than it is carries real costs (lost adoption, lost trust), so assurance and communication matter as well as mechanism.

## The four-part framework: policy, mechanism, assurance, incentive

Analyse every protection problem along four axes, and remember they interact:

- **Policy**: what the system is supposed to achieve. Many famous failures are policy failures, not mechanism failures. The 9/11 hijackers carried short knives that the screening policy of the day allowed; the screeners did what they were told.
- **Mechanism**: the machinery that implements the policy (ciphers, access controls, tamper resistance, procedures). A mechanism is only as good as the policy it serves.
- **Assurance**: how much reliance you can place on each mechanism, and on the mechanisms working together. Airport screening confiscates tons of harmless items while missing a large share of real weapons put through in tests: poor assurance in both directions.
- **Incentive**: the motives of the people who guard and maintain the system, and the motives of attackers. Misaligned incentives explain many weak policies.

Apply it:

- For each control in a design, write one line per axis. If you cannot state the policy it serves, or nobody is motivated to keep it working, the control is decoration.
- Prefer effective controls over visible ones. Decision makers are rewarded for controls people can see, which produces security theatre: measures that make people feel safer without making them safer. Reinforced cockpit doors were cheap and removed most of the hijacking risk; mass passenger screening was costly and weak, and the soft targets (unscreened ground staff, unguarded parked aircraft) stayed open.
- Expect threat inflation. Politicians, media, vendors, officials and researchers all gain from exaggerating dramatic threats. Much of the damage from terrorism comes from the overreaction. Put risks in context and advise on realistic likelihoods.
- Budget for the boring catastrophic risk. Pandemic disease topped Britain's risk register, yet terrorism got the attention and money; countries that set priorities rationally did better.
- Learn from history. Complexity accumulates over time and causes failures, and knowing how a system got its shape helps you navigate it. Engineers learn more from the one bridge that fell than from the hundred that stand.

## What four environments teach

### A bank

- Insiders are the main threat to core bookkeeping. Roughly one percent of branch staff are dismissed each year, mostly for small thefts. Defend with double-entry rules (every debit matched by a credit, so money moves but is never created), dual authorisation of large transfers, alarms on unusual volumes or patterns, and mandatory vacations with access removed.
- Authenticating ATM and card transactions against both outsiders and insiders is harder than it looks; waves of "phantom withdrawals" followed loopholes found by criminals or staff. ATMs were the first large-scale commercial use of cryptography and shaped its standards.
- Online banking moved the attack to the customer. Phishing defeated 1990s-era mechanisms; banks added SMS codes; criminals answered with SIM swaps, persuading a phone shop to move the victim's number to a new phone. Treat this as an arms race spanning authentication, usability, psychology, operations and economics.
- High-value interbank messaging (payments, securities, letters of credit) is the prize for sophisticated attackers, including state actors. Defend it with bookkeeping controls, access control and cryptography together.
- Physical branches are partly theatre; the real control is the alarm system linked to a monitoring centre, with cryptography so a robber cannot forge an "all's well" signal.

### A military base

- Encryption alone is not enough when the enemy can locate and attack the transmitter; low-probability-of-intercept techniques hide the fact of communication. Covert communication also matters for evading censorship (from the 2nd edition).
- Electronic warfare developed spoofing, jamming, deception and denial-of-service tactics, with countermeasures and counter-countermeasures, decades before the Internet saw them.
- Classified information is kept in separate systems and compartments with flow rules: information may move up to a more restrictive level but never down. Intelligence collection follows the same shape: data flows up to the analyst, while the target must not learn what was intercepted (from the 2nd edition). Automating these rules was expensive and hard, and produced the access control in today's phones and laptops.
- Protecting nuclear weapons produced authentication schemes, sensor alarms and biometrics now used in civilian life.
- Military software is maintained for decades; consumer goods with software now face the same need. EU law from 2019 requires sellers to maintain digital components for a period the customer can reasonably expect, which for cars and appliances means about ten years after sale. Pick languages, toolchains and dependencies you can still build and patch decades later.
- Current note: the EU Cyber Resilience Act (adopted 2024) goes further, requiring makers of products with digital elements to handle vulnerabilities and ship security updates over a declared support period, normally at least five years.

### A hospital

- Safety usability kills: medical device usability failures are estimated to cause deaths on the scale of road accidents. Mixed models of infusion pumps with different controls in one ward multiply fatal errors.
- Patient records need fine-grained, context-dependent access rules, for example "nurses may see records of patients treated in their department within the last 90 days." European case law gives patients a right to limit access to the clinicians caring for them; such rules are harder to implement than role checks.
- Anonymising records for research is hard. Removing or encrypting names does not stop re-identification from a few attributes (sex, birth year, condition, date of treatment), and the problem gets worse as more contextual and genetic data accumulate.
- New technology brings poorly understood failure modes. When WannaCry hit UK hospitals in 2017, they shut their networks and had to close emergency departments because X-rays now travelled through a remote server. They had standby generators but no standby network. Cloud services improve average reliability but make failures larger, more complex and correlated.
- Accessory control (devices authenticating spare parts, like printers authenticating cartridges) is sold as safety but serves pricing, and it adds fragility when supply chains break.
- Healthcare is the largest source of reported privacy breaches where reporting is mandatory.

### The home

- Households already rely on secure systems: online banking, online prescriptions, insulin pumps that talk to base stations, alarms sending encrypted heartbeats.
- Removing a user action can remove a security property. Keyless car entry dropped the button press, so a thief can relay the radio challenge from a key left near the front door; car thefts rose after it shipped.
- Phone networks authenticate handsets cryptographically, but false base stations (IMSI catchers) intercept traffic, and carriers that readily issue replacement SIMs let criminals take over a number and raid bank accounts.
- Prepayment meters use short purchased codes, even off-grid; that is a security protocol millions rely on.
- Microphones and cameras now sit in most homes, with speech processed in the cloud. The security of your home increasingly depends on remote systems you do not control. Europe recalled a children's smartwatch in 2019 because it sent unencrypted data to its cloud, letting anyone download a child's location history.

## Vocabulary: say exactly what you mean

Loose terms cause real vulnerabilities. Use these meanings in specs, threat models and reviews.

### System

The word can mean (1) a product or component; (2) that plus operating system and infrastructure; (3) that plus applications, client and cloud; (4) plus IT staff; (5) plus internal users and management; (6) plus customers and external users. Vendors and evaluators usually mean the first two; businesses mean the sixth. Products certified secure at level 1 or 2 regularly break when a particular application runs on them or when people use them in unanticipated ways. Default to level 6: ignoring the people, and so ignoring usability, is one of the largest causes of security failure. The earliest edition added a seventh level: everything plus the surrounding environment of media, competitors, regulators and politicians, which matters when liability and public perception drive the design (from the 1st edition).

### Players

- **Subject**: a physical person in any role (operator, principal, victim). **Person**: a physical or legal person (a company, a government).
- **Principal**: any entity that takes part in a security system: a subject, a person, a role, a device, or a channel (a port, a key). Principals can be compound: a group (Alice or Bob), a conjunction (Alice and Bob together), a compound role (Alice as Bob's manager), or a delegation (Bob acting for Alice).
- **Group versus role**: a group is a set of principals; a role is a set of functions held by different people in succession ("the officer of the watch"). Do not model one with the other.
- When a spec says "Alice authenticates to Bob," ask: does she prove her name or a credential? Is it Alice, or her device or software agent? Could it be someone she lent the card to, someone who stole her phone, or someone who compromised her laptop?
- **Identity**: strictly, a correspondence showing that two names refer to the same principal (the Bob in one role is the Bob in another). It is often misused to mean just "name." Keep the two apart in data models.

### Trust

- A **trusted** component is one whose failure can break the security policy. A **trustworthy** component is one that will not fail. An insider selling keys is trusted but not trustworthy.
- Minimise what must be trusted; then work to make what remains trustworthy. When someone calls a component trusted, ask whether they mean approved, insurable, insured, or merely "won't get me fired." Say which.
- Another definition stresses that a trusted element is one whose integrity you cannot confirm by watching it work, so it must fail in a way that is evident and safe (from the 1st edition).

### Secrecy, confidentiality, privacy, anonymity

- **Secrecy**: the engineering effect of mechanisms (cryptography, access control) that limit which principals can access information.
- **Confidentiality**: an obligation to protect someone else's secrets that you hold.
- **Privacy**: the ability or right to protect your personal information and personal space; it extends to families but not to companies. Privacy is secrecy for the individual's benefit; confidentiality is secrecy for the organisation's.
- Protect **metadata**, not only content. Who talked to whom, and when, can reveal as much as the message (messages with a sexual health clinic, a photo outside a support-group meeting). Some literature calls content secrecy "message content confidentiality" and anonymity "source or destination confidentiality" (from the 1st edition).
- **Anonymity** needs a crowd to hide in and is hard to achieve alone. Legal systems make traffic data easier to obtain than content, and traffic data is often more useful to investigators.

### Authenticity and integrity

- In protocol work, **authenticity** means integrity plus freshness: the message is unaltered and is not a replay. A cheque past its validity period still has integrity but is no longer valid.
- Meanings shift with context. Military usage applies authenticity to principals and their orders and integrity to stored data (from the 1st edition); a forensic officer preserves the integrity of a forged cheque. Define the terms in each spec.

### Hacks and failures

- A **hack** is something the system's rules permit but its designers did not anticipate or want. Hacks happen at every layer: the maths of a cipher, the power draw of the chip running it, or the person holding the device. They target tax codes, markets, elections and minds as well as software. A popular hack may be blocked or may become normal.
- A **vulnerability** is a property of a system or its environment that, combined with a threat, can lead to a **security failure**: a breach of the security policy.
- A **security policy** is a short statement of the protection strategy (for example, credits and debits balance in every transaction and transfers above a threshold need two managers).
- A **security target** is the detailed specification of how a particular product implements the policy (encryption, signatures, access control, audit) and is the yardstick for evaluation. A **protection profile** sits between them: like a target, but product-independent so products can be compared.
- **Protection** names an abstract property, such as confidentiality or integrity, that you can reason about independently of implementation.

### Safety terms, side by side

- A **critical** component is one whose failure, given a **hazard**, could cause an accident. **Danger** is the probability that a hazard leads to an accident; **risk** combines hazard level with danger and with latency (exposure and duration). **Uncertainty** is risk you cannot quantify. **Safety** is freedom from accidents.
- A **safety policy** states how risks stay below an acceptable threshold; a **safety case** argues it for a specific component. Use the parallel structure when a system needs both a security case and a safety case.

## Words as power

- "Security" means incompatible things to different stakeholders: to an employer, the ability to monitor staff; to staff, freedom from monitoring. Ask whose security a feature serves.
- As system owners increasingly use security mechanisms for commercial advantage over their users, expect deceptive language. Formalise the policy and the target even when that is inconvenient for whoever wants to stay vague.

## Related

- `../../Fundamentals/Opponents/opponents.md` — who attacks, with what capabilities and motives; the input to every policy.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — why the human levels of the system fail, and how to design for them.
- `../../Fundamentals/Protocols/protocols.md` — authenticity as integrity plus freshness, worked out in protocols.
- `../../Fundamentals/AccessControl/accessControl.md` — principals, groups, roles and the mechanisms that enforce policy.
- `../../Fundamentals/Economics/economics.md` — incentives, the fourth axis of the framework.
- `../../InDepth/MultilevelSecurity/multilevelSecurity.md` — the military information-flow rules in depth.
- `../../InDepth/InferenceControl/inferenceControl.md` — why anonymising records is hard.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — bookkeeping and insider controls in detail.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — security targets, protection profiles, and long-term maintenance.
