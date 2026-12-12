---
name: security-secure-systems-development
description: "How to manage the development of systems with security and safety requirements, covering risk registers and annual loss expectancy, insurance and herd behaviour, hazard elimination, fault and threat trees, FMEA, threat modelling and STRIDE, quantifying human error, fault masking, safety cases, prioritising protection against reward, waterfall, V-model, spiral and agile development, the secure development lifecycle, gated releases, SaaS and canary deployment, site reliability engineering and error budgets, technical debt, DevSecOps, the vulnerability cycle, CVE and coordinated disclosure, incident response, organisational failure, security requirements engineering, and building the team, based on Chapter 27 (Secure Systems Development) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when planning a security programme or SDL, writing a threat model or risk register, setting quality gates or bug bars, designing CI/CD, rollout, rollback or patch processes, triaging CVEs, setting up a vulnerability disclosure or bug bounty programme, writing an incident response plan, or when the user mentions threat modeling, STRIDE, attack tree, FMEA, safety case, ALE, SDL, shift left, DevSecOps, SRE, error budget, canary, patch Tuesday, CVE, CVSS, coordinated disclosure, CERT, SIEM, technical debt or security champion."
---

# Secure Systems Development

There is no silver bullet for building secure systems; managing secure development is fox knowledge, thousands of small lessons rather than one big idea. Ask two questions throughout: are we building the right system (validation) and are we building it right (verification). Get the requirements clear, borrow the systematic hazard analysis of safety engineering, assume a malicious opponent rather than random failure, run development as a learning process that finds and fixes whole classes of bugs, plan for the vulnerability cycle before you ship, and treat organisational behaviour as a first-class source of failure.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Design hazards out before adding controls**, shrinking the trusted base so that what remains fails safely rather than merely working correctly.
- **Threat-model with an adversary and insiders in view**, listing your assets and the attacker's, then applying STRIDE at each trust boundary and keeping the model with the code.
- **Back each serious hazard with at least two independent, diverse mechanisms**, and keep masked faults visible and alerting rather than silently absorbed.
- **When you fix a vulnerability, fix its class**, searching for siblings and adding a toolchain check, because attackers diff your patches.
- **Roll out through canaries with tested rollback**, keeping versions compatible across schema changes, and spend an explicit error budget on drills rather than chasing needless availability.
- **Keep an SBOM, pin and verify dependencies, and sign builds**, so you know what you ship and can act when a component's vulnerability appears.
- **Make reporting bugs easy and rewarded, and plan incident response before you ship**: monitoring, repair, patch distribution through the normal process run faster, and prepared communications.
- **Label which risk figures are measured and which are guesses**, and get independent reviewers from several backgrounds rather than ones chosen to be gentle.

### Red flags

- A risk register or ALE table with no distinction between measured losses and guesses.
- Security budgets justified by the current fashion instead of the firm's actual losses.
- No threat model, or one that omits insiders and the assets available to attackers.
- A safety case kept apart from the product documentation and never updated.
- Critical decisions resting on a single sensor, a single reviewer or a single unverified assumption about operator skill.
- Redundancy that masks failures without alerting anyone.
- Emergency procedures that are rarely exercised, or an emergency patch path never tested.
- A fix for one vulnerability with no search for siblings or toolchain change.
- "Zero CVEs" pursued by box-ticking, or CVEs ignored because nobody owns the dependency list.
- No SBOM, unpinned dependencies, or unsigned builds.
- A disclosure policy that threatens researchers, or no way for outsiders to report bugs.
- Compliance certificates treated as proof of security.
- Bugs fixed silently, a mixed coding style, or security owned only by one guru.
- Reviewers chosen because they will not ask for expensive changes.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Threat model scope, assets, attacker assets and insiders | A threat model file (STRIDE per trust boundary) kept with the code | Review that each new trust boundary or data flow updates the model |
| Bug bars and quality gates per release | CI gates for static analysis, dependency scanning, secret scanning, fuzzing | Tests that a gate fails the build on a seeded violation |
| Which components fail open and which fail secure | Explicit failure-mode handling, throttling and load shedding | Fault-injection and chaos tests of each failure mode |
| Rollout and rollback strategy | Canary deployment, feature flags, backward-compatible migrations | Tests of mixed-version operation and automated rollback |
| Error budget and availability target | SLOs, monitoring of latency, traffic, errors and saturation | Alert tests; review that experiments stay within budget |
| Dependency policy | SBOM generation, pinned and verified dependencies, signed builds | Checks that SBOM matches the build; provenance verification |
| Vulnerability intake and disclosure | A security contact (`security.txt`), triage runbook, CVE handling, optional bounty | Review that reports reach an owner within the stated time |
| Class-level remediation | A new lint or analysis rule for each fixed vulnerability class | A regression test per class, run across the whole codebase |
| Incident response roles and communications | Runbooks, contact lists, prepared statements, notification deadlines | Scheduled tabletop exercises and post-incident reviews |

## Safety and security together

- Safety and security are both emergent properties, both must be designed in, and they are entangled: accidents open systems to attack, and attacks can make systems dangerous. Teach and plan them together.
- The difference is the failure model. Safety handles random failures; security assumes an adversary who makes components fail at the worst moment in the worst way. A one-in-a-billion failure condition gives no assurance if an attacker can force its preconditions. Anderson calls this "programming Satan's computer" as opposed to Murphy's, and it is harder to test.

## Risk management

- A risk register lists bad events, scores each for severity and likelihood (often 1 to 5 each, multiplied), records the mitigations, re-scores, ranks, and assigns each risk to a named senior owner.
- National registers rate events by possible deaths and expected frequency. They fail when the body that allocates money is captured by one community: the UK put pandemic flu at the top yet spent its resilience budget on terrorism, and agencies inflated nuclear-terror scenarios to protect budgets.
- Annual loss expectancy (ALE) multiplies loss per incident by expected incidents per year. Common losses (teller theft) have real data; rare large losses (a big funds-transfer fraud) are guesses. Know which entries are data, which are guesswork and which are office politics. Insurance quotes can sanity-check the rare ones.
- Product risks are governed by sector rules (cars, aircraft, medical devices, rail) shaped by past accidents and lobbying; the EU increasingly sets them worldwide.
- Cyber insurance is cyclical and competitive, so insurers assess little and avoid correlated risks. Much insurance really protects executives: negligence is judged against what the profession normally does, which rewards following the herd and explains why security spending follows fashions (hackers, viruses, firewalls, PKI, blockchains). Keep a level head about the real threats.
- Risk dynamics (from the 2nd edition): low fraud breeds complacency until losses explode, then the cycle repeats (US phone companies took turns as the favoured target on roughly a seven-year cycle). People also compensate for safety measures by taking more risk (the risk thermostat). When incidents become rare, guards doze and budgets erode; organisational memory decays with staff turnover and reorganisations. Build controls that survive long quiet periods.

## Lessons from safety-critical systems

- Safety methodology: identify hazards and assess risks; choose a strategy (avoid, constrain, add redundancy); trace hazards to the critical components and operator procedures; specify safety functional requirements and safety integrity requirements; plan testing. The outcome is a system plus a safety case that shows due care. IEC 61508 is the generic framework; sector standards follow (ISO 26262 for road vehicles).
- In complex supply chains (car brand, OEM, Tier 1 suppliers) the brand carries liability and seeks indemnities, while suppliers deliver much of the safety function. Safety certification can delay security patches.

### Hazard elimination

- Best of all, design the hazard out. A motor-reversing circuit can be rearranged so that a stuck switch shorts the motor instead of the battery; the goal is correct failure, not just correct operation.
- In security, minimising the trusted computing base is hazard elimination. Early SWIFT let banks exchange authentication keys directly so the network operator could not forge transactions.
- In privacy, a contact-tracing design that keeps contact history on phones removes the central location database; what remains is an explicit policy trade between privacy and tracing power.

### Fault trees and threat trees

- A fault tree starts from an undesired outcome and recursively lists causes. In security it is a threat tree (attack tree): the root is, say, card forgery, and leaves include shoulder surfing, false terminals, insiders, key theft and protocol failure.
- Use the tree to see combinations of technical attack, operational blunder and physical penetration, and to find shared nodes where one countermeasure blocks many paths. Variants add countermeasure and counter-countermeasure branches. A complete tree is an attack manual, so protect it.

### Failure modes and effects analysis

- FMEA works bottom-up, tracing each component failure to its effect on the mission. It suits systems with a few well-understood critical parts (engines on an aircraft).
- The Challenger loss shows that the analysis fails at organisational boundaries: the manager knew of O-ring damage, the contractor knew cold made it worse, and the two facts never met. Where protection crosses institutions, analyse law, incentives and communication as well as engineering.

### Threat modelling

- Fault trees and FMEA depend on expert understanding and break with subtle changes, so combine top-down and bottom-up methods with domain lore.
- Extend safety analyses with an adversary: add a malicious node wherever FMEA has a component (an infotainment unit injecting a "lamp off" message on the CAN bus at speed, which motivates a gateway firewall between cabin and powertrain buses, the worked example in the vehicle cybersecurity standard).
- Model insiders explicitly. Double-entry bookkeeping was built to survive one dishonest clerk; modern systems should limit the damage from any single compromised component.
- Microsoft's meet-in-the-middle method: list the assets you protect and the assets available to the attacker (signing up, feeding inputs, getting a call-centre job); trace attack paths between modules; mark trust levels and barriers; apply spoofing, tampering, repudiation, information disclosure, denial of service and elevation of privilege (STRIDE) at each barrier. Reuse the model to target architecture reviews, code reviews and penetration tests.
- Manage the mass of findings with a hazard-versus-mechanism matrix (for example, require at least two independent mechanisms per serious hazard and check each column has two entries), or with STPA, which designs controls top-down from hazards and helps untangle interacting control loops. A hierarchy of security goals, drawn from known security policies, keeps the complexity manageable.
- Current note: model AI features as untrusted-input processors. Prompt injection lets any text the model reads (web pages, emails, documents, tool output) act as instructions, so treat model output that triggers actions as attacker-controllable and gate it.

### Quantifying risk and human error

- Component failure rates can be measured; bug counts can be tracked; operator error rates are known from human-factors work (Reason's work on human error is the standard reference).
- Error rates depend on familiarity, complexity, stress and cues to success: perhaps one in 100,000 for a simple, frequent, well-cued task, but worse than even odds for a novel task done under pressure in a confusing environment. The worst mistakes happen when real alarms go off (Three Mile Island, Chernobyl, many air accidents).
- Default to a safe state (scram the reactor, level the aircraft, stop the car at the roadside), but the safe state can be hard to sense. The 737 MAX dived because one faulty angle-of-attack sensor confused the control software.
- Keep emergency information and controls simple. Modern displays tempt designers to show everything; fifty alarms and menu-buried screens defeat stressed operators. UI confusion over which helm station had control caused the USS McCain collision.
- Expect the worst security blunders in important but rarely performed tasks (key ceremonies, recovery, incident handling). Present risk in ways that match users' mental models, and make the stressed reaction the safe one.
- Be realistic about operator skill: a licensed pilot is predictable; a car driver may be old, young, distracted or drunk. Use training (simulators) as usability testing.
- The 737 MAX's MCAS escaped proper FMEA because engineers under schedule pressure assumed pilots would cope; it used one sensor of two. Aviation standards also require diverse measurement, not just redundancy, to avoid common-mode failure.
- Fault masking: majority voting hides a failed unit and quietly erodes the margin. Keep faults visible and testable even when their effects are masked.
- Integrate the safety case and test criteria with mainstream product documentation; a separate safety case is sidelined after approval and goes stale (the MAX's usability assumptions were carried over unchanged from the older model).

## Prioritising protection goals

- For a new or radically changed product, derive priorities from first principles and refine numerical risk estimates from the real environment.
- In business, trade risk against reward. A fraud loss that triples while revenue doubles can raise profit far more than eliminating fraud would. Fraud teams that report to sales (who value the extra approved baskets) outperform those reporting to finance (who see only cost).
- Do not over-engineer reliability: if users reach you through networks that are up 99%, aiming for 99.99% wastes money. Set an error budget and spend it on deliberate failure drills and experiments.
- "Zero open CVEs" may be a reasonable goal for a firm that wrote its own stack; most firms must prioritise.
- Distrust anyone who only talks about tightening security. Often controls are tight enough and need refocusing. Self-checkout went from heavy-handed weight checks to staffless app-based stores; the winners started forgiving and tuned with experience. Many now-standard business models (self-service supermarkets, money-back mail order) once looked too risky; profit is the reward for risk, but fast growth (Zoom in 2020) forces fast security catch-up.
- Safety trade-offs are irrational in practice: the implied value of a life ranges from tens of thousands of dollars (road junctions) to hundreds of millions (train protection), and hostile intent makes people far more risk-averse than the same random risk.

## Methodology

- About 30% of large projects still fail; tools let us climb higher before falling. Complexity is either incidental (bad tools; fixed with high-level languages, static analysis, and memory-safe languages such as Rust instead of C) or intrinsic (big problems; managed by decomposition and limits on interaction).

### Top-down design

- The waterfall model runs requirements, specification, implementation and unit test, integration and system test, then operations; the V-model mirrors each design step with a test step (used in aerospace and ISO 26262). Both are one-way: they verify that requirements were met but do not evolve them.
- Use top-down when requirements are known in advance and you get one shot: a compiler, a cryptographic processor with a fixed transaction set and evaluation target, a space probe. It forces early clarity, gives milestones, and makes changes visible and chargeable.
- It fails when requirements are unknown, the environment changes, or the user interface needs prototyping. Rigid processes deliver beautiful equipment too late (German versus British radar in the Second World War). Most effort goes into maintaining existing products (70 to 80% of lifetime cost), so for most products the maintenance is the product.

### Iterative design: spiral and agile

- The spiral model runs a fixed number of prototype iterations with a risk review at each, so you can stop early. Solve the worst problem first.
- Agile (solve your worst problem, then repeat) descends from Harlan Mills's incremental development and Microsoft's practice: every generation must be viable. The core technology is automated regression testing of a daily build; without it, roughly 15% of bug fixes introduced or reintroduced bugs.
- Make developers own their bugs instead of throwing code over the wall to testers; it holds back careless programmers and shifts work to careful ones.

### The secure development lifecycle

- Microsoft's Trustworthy Computing memo (2002) halted feature work for security training and produced the SDL. Its simplified form: training for all developers, then requirements (risk assessment, quality gates or bug bars, requirements reviewed at least every six months), design (threat modelling, attack surface), implementation (approved tools, banned unsafe functions, static analysis), verification (dynamic analysis, fuzzing, attack-surface review) and release (incident response plan, final security review).
- Organisational supports: a subject-matter expert outside the team and a security or privacy champion inside it, plus a maturity model. The Capability Maturity Model found that teams, not individuals, carry competence: new teams underestimate work and vary widely, while settled teams predict both mean and variance better. Keep good teams together.

### Gated development

- Automated tests alone serve security poorly: security properties are emergent and diverse, specific attacks need specific remedies, and many flaws cross abstraction layers (a specification error meeting a UI feature). Regression tests are still necessary because features interact.
- Gate releases: periodically push a candidate through extra security tests, compatibility testing or recertification.
- Security requirements evolve with threats, platforms and tools; upgrading a static analyser may reveal hundreds of "new" bugs to triage.
- When a vulnerability is found, fix the class, not the instance: whoever wrote it probably wrote similar ones, and attackers diff your patch. Update the toolchain to find and eliminate all siblings.
- Bundle patches on a predictable cadence so customers can plan (Patch Tuesday from 2003; continuous updates for consumers since 2015). Many apps ship with vulnerable open-source libraries that a simple update would fix.
- Connected safety-critical products now need patch cycles, and each patch may need expensive regression testing across many suppliers' units (lab cars, test fleets). Software-centred firms ship fixes in weeks that take legacy industries years. Plan support for development, sale and a long tail after sale.

### Software as a service

- Continuous integration and deployment replace thousands of customer-managed versions. Test against staging snapshots, then roll forward through canaries behind a load balancer (send about 1% of traffic to the new version, watch, expand). Keep intermediate versions compatible with both old and new schemas so users flapping between versions do not break.
- Fast fixes mean you can reach a quality target with less pre-release testing, and telemetry shows how usability fails in real use. Controlled A/B experiments can tune security too (browser certificate warnings), but each experiment's effect is small and scale wins, which also increases lock-in.
- Infrastructure as code: package dependencies in containers, let applications deploy themselves through platform APIs, prefer declarative tooling.
- Site reliability engineering: set a realistic availability target, spend the error budget on rollback-ready releases, experiments and deliberate outages (chaos engineering, data-centre fire drills). Most outages come from changes, so monitor latency, traffic, errors and saturation and roll back fast.
- Technical debt (skipped documentation, kludges, untested fixes, missing controls) accrues interest until systems must be replaced. It is usually a symptom of poor management or misaligned incentives; aim to run debt-free.

### DevSecOps

- Bring agile to security: maintain an existing rating or safety case while responding to new threats. Some controls must be reinvented; DevOps erodes the old separation between development and production that banks relied on, so redesign separation of duties.
- Enterprise ecosystem (Azure-style): auditors require an SDL; dozens of tools for threat modelling, static and dynamic analysis, fuzzing, monitoring, orchestration and response force staff to copy data between them. Automate the glue or the security team burns out. Shift left: engage experts early, run pre-commit static analysis, add checks for authentication mistakes, crypto misuse and injection, scan configuration and staging for exposed credentials and keys, then close the loop with monitoring, penetration tests and bug bounties.
- Infrastructure ecosystem (Google-style): reliability first. Design for recoverability and understandability, keep humans off production (route changes through tool proxies, since manual router commands cause most network outages), test least privilege, handle personal data in test environments, and test break-glass access.
- SRE and security sometimes conflict: alarms should be predictable, but security benefits from randomisation.
- Compartmentalise into microservices and shards with defensible boundaries so that compromising the catalogue does not let an attacker spend as another user; limit blast radius so you can handle an intrusion without going offline. Decide which components fail open and which fail secure, what degraded service is acceptable under attack, and how load shedding and throttling work, then test it.
- Use shared frameworks: web frameworks that prevent injection and cross-site scripting by construction; a single front end that terminates TLS, so certificates and ciphersuites change in one place and DDoS protection sits there too; type encapsulation for URLs and SQL to shrink what needs review; misuse-resistant crypto APIs bound to a key management service.
- Build a learning system: track security tickets, security-failed builds and time to compliance, and make security work visible through sprints. Managing to the metrics leaves security staff chasing numbers that justify the team instead of keeping attackers out. Expect conflicts to follow the org chart and keep them constructive.
- Current note: supply-chain integrity is now central. Keep a software bill of materials (SBOM), pin and verify dependencies, sign builds and record provenance (Sigstore, SLSA), and follow the NIST Secure Software Development Framework (SP 800-218). The 2024 xz-utils backdoor showed a patient contributor inserting a backdoor into a widely used library.
- Current note: memory-safe languages (Rust, Go, Swift, managed runtimes) are now recommended by government agencies for new code; for C and C++ keep strict conventions with sanitisers, fuzzing and static analysis.

## The vulnerability cycle

- "Penetrate and patch" was once dismissed, but formal methods did not deliver outside niches such as crypto devices, so the answer became managing the patch cycle well.
- A researcher (customer, academic, agency contractor, criminal) finds a bug and may sell it. Bug bounties range from thousands to over a million dollars; exploit brokers pay millions for remote phone exploits. Big bounties also tempt people to insert bugs deliberately into open-source projects.
- A zero-day is used before a patch exists; once patched, attackers reverse the patch and hit everyone who has not updated.
- Stakeholders diverge: vendors want fewer bugs found and cheap patches (and may owe indemnities in industries like cars, so they stall); customers dislike patching; researchers want credit or cash; intelligence agencies want early access to exploit; security vendors profit from unpatched holes; enterprises dislike testing and rolling out patches, and most lack an asset inventory good enough to cope.
- Responsible disclosure through CERTs (CSIRTs) emerged as the compromise: the threat of publication moves vendors, the delay gives time for a tested fix, researchers get credit, customers get fixes with reports.

### CVE, CVSS and NVD

- CVE identifiers name vulnerabilities in released software; CVSS scores severity from attack vector, complexity, privileges, impact, exploit and patch availability; the NVD aggregates them. Automate tracking; there are too many for manual work.
- Economists debated minimal disclosure (most exploits come from reversed patches) against disclosure as the only force that makes vendors patch; the current arrangement has been stable for over a decade.
- Current note: CVSS v4.0 (2023) is current; supplement severity with exploitation evidence such as CISA's Known Exploited Vulnerabilities catalogue and EPSS probabilities when prioritising.

### Coordinated disclosure

- Legacy industries still sue researchers (Volkswagen against the academics who disclosed key-fob flaws already used by thieves, and lost). Bug bounties and regular patching work better than lawyers.
- Supply chains broke simple responsible disclosure: a researcher reported to the supplier, who told the car maker at the last minute. Coordinated disclosure brings in every affected party. Even a toy may depend on several operating systems and a cloud service; an unencrypted child's smartwatch triggered an EU-wide recall.
- Platform bugs (Heartbleed, Shellshock) hit thousands of embedded products whose vendors cannot patch quickly or at all. Document upstream and downstream dependencies, exercise your suppliers' bug reporting, and take part in the developer communities you depend on.
- Current note: the EU Cyber Resilience Act requires manufacturers to report actively exploited vulnerabilities and severe incidents to ENISA and national CSIRTs within tight deadlines from September 2026; plan the reporting path now.

### Incident response

- Plan four things: monitoring, repair, distribution and reassurance.
- Monitoring: learn of problems no later than attackers or the press. Build or buy threat intelligence; IoT vendors may run their own honeypots; make bug reporting easy and rewarded; join the bounty, CERT and CVE ecosystem.
- Repair: an orchestrated response from detection through identifying the responsible team to notifying suppliers upstream and customers downstream. Have alternative communications for responders.
- Distribution: plan in advance how patches reach millions of devices. Early patchers hit breakages, late patchers get attacked. Test the emergency path; in a crisis, run your normal patch process faster rather than an untested special one.
- Reassurance: brief the CEO and board in advance on handling breaches quickly and honestly, with examples. Keep emergency contact numbers. Prepare press releases for incidents of different severity so the CEO only fills in details. Remind leadership that breach-notification laws, lost customers and share-price falls make security a CEO issue.
- Update documentation, the threat model and risk paperwork whenever a fix changes the requirements (from the 2nd edition).

## Organisational mismanagement of risk

- Organisational factors are often the primary cause of failure, not a contributing one, and they grow with project size. Two-pizza teams are manageable; communication cost climbs from logarithmic (strict hierarchy) through quadratic (everyone consults everyone) towards exponential (any subset can form a committee).
- Large project failures look alike whether the outcome is unsafe, insecure or merely broken. The main cause is a thin spread of domain knowledge leading to fluctuating, conflicting requirements. The London Ambulance Service dispatch collapse (over-ambitious scope, weak specification, no real testing, resentful staff and positive feedback loops of lost vehicles and repeat calls) is the classic case; read its inquiry report and many other failure case studies. Y2K went well because the requirement was perfectly clear: keep working as now.
- Tackle the hard problem first to reduce uncertainty. Under pressure people attack an easier related problem instead (from the 2nd edition: smartcard vendors guarded chip-mask secrecy with near-nuclear physical security while real attacks used probing and power analysis that needed no design data).
- Security is open-ended: differential power analysis, Spectre, Mac malware and accurate face recognition all arrived as surprises. Checklists suit middle managers and the quality bureaucracy but displace thought and get gamed; you need open learning from alerts, frauds, incidents and complaints. Almost every firm hit by a big breach held ISO 27001 certification.
- Insider risk is politically sensitive. You cannot make staff unhelpful; embed controls in the culture and sell them as protection for staff (dual-control safe locks protect managers' families from kidnap; second signatures share the blame). Controls without a clear rationale are eroded under operational pressure (from the 2nd edition). Risk cultures vary by sector and matter.
- Poor reliability undermines control (from the 2nd edition): where many transactions go wrong and are fixed by hand, false alarms hide fraud and staff infer theft will go unnoticed. Investment in software quality, especially code walk-throughs, reduces security problems even when security was not the goal, and reliability is easier to sell to a board.
- Good CISOs are rare; the job means saying no, burns people out, and averages about two years' tenure. The culture is set by the CEO and board.
- Moral hazard: when risk is dumped on customers or third parties, staff get careless or crooked. Design decisions taken by people who will not be around when they fail (contractors, ministers on long projects) carry the same hazard; ask who will take the blame.
- Firms hire reviewers who will be gentle. If you really want a secure design, use several independent experts with different backgrounds.
- Empire-building security teams detached from budget and operations can become an obstacle that has to be dismantled (from the 2nd edition: a security team at NASA's mission control in Houston). Bring in outsiders to challenge groupthink; often one insider already knows the answer.

## Security requirements engineering (from the 2nd edition)

- Requirements engineering is the most critical and hardest task: the technical difficulty, the power struggles and the blame avoidance all meet there. Produce the security policy and target the same way you produce code, with waterfall, spiral or evolutionary methods, and let risk assessment drive them.
- You cannot predict how a system will be attacked (phone firms fought phreaks, then premium-rate fraud dominated; online merchants feared card theft, then refunds and disputes hurt most). Stop known bug classes at build time and keep a mechanism to monitor and act on changing requirements.
- Requirements change for four reasons: bug fixes, control tuning, environment change, organisational change.
- Control tuning follows experience, as banks' internal audit tunes controls from loss reports. Learn the internal-control frameworks (COSO, COBIT) and the IT audit function; they set the yardstick for regulated firms. Talk to the front-line staff who use the system; they know how to break it.
- Environment change: mechanisms that were fine in one context fail in another (card and PIN moved from ATMs to shop terminals). Where nobody owns a shared standard, each participant pushes the limits, a tragedy of the commons; assign ownership and review.
- Organisational change (mergers, restructuring, using new systems to force new working practices) can wreck morale and honesty and turn evolution into a new project.
- For a new project, learn the domain deeply: separate what is done for a reason from habit, probe for reasons, focus on what will change, and study the application's history. Iterate the specification: first describe the application and risks and draft a policy; then gather middle management and audit comments and recycle checklists; then circulate to senior management, auditors, insurers and evaluators.
- Parallelise: many people with diverse backgrounds thinking for a day each find more threats than one consultant for twenty days. An exam exercise on a lottery found threats such as jamming the radio time signal, and checklist items such as binding each ticket to its draw. Weight brainstorming and project boards by who bears the costs and risks; do not let one department design a system everyone else must use.

## Managing the team

- Elite engineers: the chief-programmer team surrounded a star with a toolsmith, tester and language lawyer. Modern firms try to hire only strong engineers but need a career path that rewards people who want to keep writing code. Organisations that make engineers become managers, or keep technical staff permanently below generalist managers, struggle to keep talent.
- Diversity: computing was once majority female and remains near balance in some countries, so the imbalance is cultural. Diverse teams work better; real change comes when there are enough women to change the culture. Manage people rather than work; remove bullies, who often also flatter upwards and judge staff by presenteeism.
- Skills: balance keeping teams together against rotating people to spread knowledge and avoid single points of knowledge. A team may need platform developers, a user advocate for usability and safety, an architect, an API language lawyer, a test engineer, a toolsmith and A/B or certification specialists; give people more than one skill.
- Attitudes: short daily stand-ups or regular progress meetings; never fix bugs quietly, because bugs cluster; track them in a ticketing system that yields statistics; declare errors openly, as air traffic controllers do, so others can react.
- Agree a house style early (formatting and comment conventions) in one afternoon; consistency matters more than which style.
- Make every developer responsible for their own code's security, put everyone through a security boot camp, and keep layered subject-matter experts. The craft is managing how the specialists interact with the rest.
- Tools: memory-safe languages or strictly enforced C and C++ conventions with static analysis; maintained crypto libraries with safe modes (GCM rather than default ECB); tools for injection, cross-site scripting and cloud misconfiguration such as public storage buckets. Adopting a static analyser mid-project brings thousands of findings and schedule slips; plan for triage. Buy carefully, because the security market has many unscrupulous sellers, and integrate what you buy.
- Protect APIs: architecture is defined by interfaces and decays by a thousand ad hoc variants. Use type safety, and beware high fan-out (an HSM API extended for many banks' legacy systems became insecure through feature interactions); consider a common core with per-client adapters.
- Tech managers must understand both technology and people; HR cannot do it. Create leadership roles for star engineers (R&D, institutional memory, moral leadership, recruiting), and think about the engineering professions in your firm and who will merge the safety and security professions.

## Related

- `../AssuranceAndSustainability/assuranceAndSustainability.md` — evaluation, reliability growth, hostile review and long-term patching.
- `../SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — breach-notification law, forensics and privacy requirements.
- `../BeyondComputerSaysNo/beyondComputerSaysNo.md` — complexity, sustainability and politics as the field's open problems.
- `../../Fundamentals/Economics/economics.md` — disclosure economics, moral hazard and the vulnerability market.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — human error, cognitive bias and security usability.
- `../../Fundamentals/Opponents/opponents.md` — who attacks, which feeds the threat model.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — internal control, separation of duties and technical debt in banks.
- `../../InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — API feature interactions in HSMs.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — monitoring, intrusion detection and SIEM.
- `../../InDepth/NewDirections/newDirections.md` — autonomous vehicles and machine-learning threats.
