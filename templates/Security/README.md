## AI Skills

> **Examples and the project's language.** These skills rarely show code. When one does, or when you turn its guidance into code, write it in the project's language and idioms, listed under *Project Languages* in `AGENTS.md`.

Before threat-modeling, designing or reviewing authentication, access
control, cryptography, a protocol, payments, personal data, logging and
monitoring, device or hardware trust, or anything that crosses a trust
boundary, find the skills that apply to the task in the tables below and
read them.

Do not read every skill file by default. Read only the skills whose
"Use when" matches the task, and follow their "Related" links to other
skills only when needed.

Each skill opens with **Essentials**: the rules to apply, the red flags to
check for, and the decisions to hand off. Read that first; it is usually
enough for a design or review. Read a later section only when the task
turns on it (the attack it explains, the case it cites, the older
technique it covers), and read its heading list before the section.

Each skill comes from one chapter of Ross Anderson's *Security Engineering:
A Guide to Building Dependable Distributed Systems*, 3rd edition (Wiley,
2020), merged with what the 1st (2001) and 2nd (2008) editions cover that
the 3rd edition dropped or treated more briefly; that material is marked
"(from the 1st edition)" or "(from the 2nd edition)". The skills are
written in this kit's own words as guidance, not a reproduction of the
book. Where practice has moved on since 2020 (passkeys, post-quantum
cryptography, memory-safe languages, supply-chain attacks, prompt
injection, new regulation), a skill carries a short "Current note".

### Part I: Foundations

| Ch | Skill | Use when |
|---|---|---|
| 1 | `./Fundamentals/WhatIsSecurityEngineering/whatIsSecurityEngineering.md` | Framing a protection problem or threat model: setting the policy, judging real controls versus security theatre, or defining trust, identity, privacy, and system scope. |
| 2 | `./Fundamentals/Opponents/opponents.md` | Writing a threat model or choosing which attackers to resist: state actors, cybercrime, insiders, competitors, researchers, abusers; recovery, payment, logging, and abusability decisions. |
| 3 | `./Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` | Designing login, recovery, second factors, password storage or policy, warnings, confirmations, anti-phishing, payment approval, bot defences, or staff procedures; phishing, social engineering, dark patterns. |
| 4 | `./Fundamentals/Protocols/protocols.md` | Designing or reviewing authentication, pairing, token, signing, one-time-code, SSO or OAuth, or key-distribution flows; replay, relay, reflection, key reuse, key management, or protocol verification. |
| 5 | `./Fundamentals/Cryptography/cryptography.md` | Code encrypts, hashes, signs, or derives keys; choosing cipher modes, nonces, padding, key sizes, hashes, or TLS settings; reviewing crypto library calls and decryption error handling. |
| 6 | `./Fundamentals/AccessControl/accessControl.md` | Designing permissions, roles, or authorization checks; granting privileges to apps, containers, or cloud identities; untrusted input reaching interpreters; sandboxing, isolation, or least privilege. |
| 7 | `./Fundamentals/DistributedSystems/distributedSystems.md` | Designing revocation, credential caching, replication, backups, failover, or DDoS defence; relying on clocks; choosing identifiers or name fields; merging records or identity systems. |
| 8 | `./Fundamentals/Economics/economics.md` | Deciding who bears the cost of failures or controls, liability and refund rules, disclosure and bug-bounty policy, support lifetimes, lock-in or interoperability, privacy defaults. |

### Part II: Security in Depth

| Ch | Skill | Use when |
|---|---|---|
| 9 | `./InDepth/MultilevelSecurity/multilevelSecurity.md` | Writing a security policy, designing mandatory access control or information flow control, data labelling, one-way transfers, integrity levels for safety systems, SELinux or sandbox policy. |
| 10 | `./InDepth/Boundaries/boundaries.md` | Designing access to shared records (patients, clients, cases, students), central versus federated data, role plus relationship access, break-glass, subject-visible audit, consent and opt-out. |
| 11 | `./InDepth/InferenceControl/inferenceControl.md` | Publishing aggregates or dashboards from personal data, releasing anonymised datasets, tokenising identifiers, location or telemetry products, training ML on personal data, choosing epsilon. |
| 12 | `./InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` | Building ledgers, payments, payouts, maker-checker approvals, fraud scoring, card or PIN handling, transaction signing or audit trails; double entry, separation of duties, chargebacks, push-payment fraud. |
| 13 | `./InDepth/LocksAndAlarms/locksAndAlarms.md` | Designing physical access control, badge or door integrations, smart buildings, heartbeat or liveness monitoring, alerting that resists false alarms and alert fatigue, or protecting server rooms. |
| 14 | `./InDepth/MonitoringAndMetering/monitoringAndMetering.md` | Designing IoT or telemetry devices, prepaid tokens or top-up codes, usage-based billing, device pairing and key provisioning, GPS-based evidence, or tamper logging where the attacker holds the device. |
| 15 | `./InDepth/NuclearCommandAndControl/nuclearCommandAndControl.md` | Designing m-of-n approvals, two-person or break-glass controls, key splitting and ceremonies, one-way key derivation, devices trusted by distrustful parties, or signatures that must carry no covert bits. |
| 16 | `./InDepth/SecurityPrintingAndSeals/securityPrintingAndSeals.md` | Relying on tamper-evident packaging, trusted device distribution, printed or QR credentials, product authentication serials, evidence seals, or inspection of IDs and documents. |
| 17 | `./InDepth/Biometrics/biometrics.md` | Adding fingerprint, face or voice authentication, selfie or document identity checks, face search or enrolment deduplication, liveness detection, or storing biometric templates. |
| 18 | `./InDepth/TamperResistance/tamperResistance.md` | Choosing or integrating an HSM, KMS, TPM, enclave, secure element or hardware wallet, designing key ceremonies, secure boot, firmware updates or provisioning, or relying on device secrets for anti-cloning. |
| 19 | `./InDepth/SideChannels/sideChannels.md` | Writing or reviewing crypto or secret comparisons, running keys on shared CPUs or enclaves, designing device fleet keys, granting apps sensor access, claiming an air gap, or releasing de-identified data. |
| 20 | `./InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` | Designing or reviewing an API between trusted and untrusted components, HSM, KMS or enclave code, disk encryption, end-to-end messaging, anonymity features, or a blockchain or smart-contract proposal. |
| 21 | `./InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` | Designing network architecture or service-to-service authentication, exposing public protocols, configuring DNS, mail, TLS certificates, firewalls, VPNs or SSH, or building intrusion detection and alerting. |
| 22 | `./InDepth/Phones/phones.md` | Building or reviewing mobile apps, SMS or phone-based authentication and recovery, third-party SDKs, permissions, on-device keys, stolen-phone handling, VOIP, or anything relying on caller ID. |
| 23 | `./InDepth/ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` | Designing for availability under deliberate jamming or flooding, relying on GPS or radio links, securing industrial control protocols, tuning detectors attackers can flood, or modelling state and disinformation threats. |
| 24 | `./InDepth/CopyrightAndDRM/copyrightAndDRM.md` | Building licence checks, activation, protected playback, anti-cheat, mobile app self-protection, watermarking or content fingerprinting, accessory authentication, or choosing an open-source licence. |
| 25 | `./InDepth/NewDirections/newDirections.md` | Building or reviewing machine-learning or LLM features, driver-assistance or autonomy software, anonymity tools, products for at-risk users, social or search platforms, or voting systems. |

### Part III: Politics, Management, and Assurance

| Ch | Skill | Use when |
|---|---|---|
| 26 | `./PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` | Designing logging, retention, location or analytics features, lawful-access handling, end-to-end encryption, moderation, evidence-grade records, cross-border data storage, or GDPR or CCPA legal bases. |
| 27 | `./PoliticsAndManagement/SecureSystemsDevelopment/secureSystemsDevelopment.md` | Writing threat models or risk registers, setting up a secure development lifecycle or DevSecOps gates, canary and rollback plans, CVE triage, disclosure or bug bounty programmes, or incident response plans. |
| 28 | `./PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` | Deciding ship readiness, pursuing or judging certifications (Common Criteria, FIPS 140, ISO 27001), planning support periods and updates, post-market monitoring, hostile review, or open-sourcing. |
| 29 | `./PoliticsAndManagement/BeyondComputerSaysNo/beyondComputerSaysNo.md` | Framing security strategy or architecture reviews, weighing who gains or loses from a control, planning long-term maintenance, or discussing the security engineer's role and governance. |

# Context for AI: Engineering Security

## 1. Start From the Opponent and the Policy

Before choosing a defence, write down who would attack the system, what
they want, what they can spend, and what the system must protect (the
policy). A control that answers no named opponent is security theatre.
`Fundamentals/Opponents/opponents.md` and
`Fundamentals/WhatIsSecurityEngineering/whatIsSecurityEngineering.md`
start every threat model.

## 2. Incentives Decide Outcomes

Systems fail where the party that could fix a risk is not the party that
bears it. Check who pays when a control fails before trusting it to be
maintained (`Fundamentals/Economics/economics.md`).

## 3. People Are Part of the System

Design for how users and staff actually behave: they skip warnings, reuse
passwords, and follow plausible instructions from attackers. A defence
that depends on users reading carefully will fail
(`Fundamentals/PsychologyAndUsability/psychologyAndUsability.md`).

## 4. Use Proven Mechanisms, Correctly

Never invent cryptography or protocols. Use vetted libraries and
standards, and check the details that break them: nonces, modes, key
separation, freshness, binding, error messages, and the APIs around keys
(`Fundamentals/Cryptography/cryptography.md`,
`Fundamentals/Protocols/protocols.md`,
`InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md`).

## 5. Report Honestly

Say which threats a change addresses and which it does not. Never claim a
system is secure because no finding was observed; name the assumptions,
the opponents considered, and what was not reviewed.
