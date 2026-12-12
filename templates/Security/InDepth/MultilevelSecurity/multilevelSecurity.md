---
name: security-multilevel-security
description: "Security policy models and multilevel security: policy model versus security target versus protection profile, classifications, clearances and compartments, the reference monitor and trusted computing base, Bell-LaPadula (no read up, no write down), tranquility and high water mark, noninterference, type enforcement, RBAC, the Biba integrity model, data diodes and guards, mandatory access control in Windows, SELinux and embedded systems, and what goes wrong (composability, cascade, covert channels, malware, polyinstantiation, overclassification and TCB bloat), based on Chapter 9 (Multilevel Security) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when writing a security policy, designing mandatory access control, information flow control, data labelling or classification, one-way transfer between networks, integrity levels for safety or OT systems, SELinux or AppArmor policy, sandboxing untrusted code, cross-domain guards, or when the user mentions Bell-LaPadula, Biba, MAC, IFC, TCB, reference monitor, covert channel, data diode, security levels, Common Criteria or protection profiles."
---

# Multilevel Security

A security policy is a short, precise statement of what protection must achieve; it sits between the threat model and the mechanisms, and it is the step most often skipped. Multilevel security (MLS) is the most thoroughly worked-out policy model there is: information may flow up the classification ladder but never down, enforced by the system regardless of what users or their programs do. Decades of investment taught that the idea is simple, but building it is expensive and its side effects are many. Its lasting value is the mandatory access control (MAC) now protecting mainstream operating systems, multilevel integrity in safety and industrial systems, and a catalogue of failure modes that apply far beyond the military. Use one big rule where one big rule really fits; most real problems need many small ones.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Write a one-page security policy model before choosing mechanisms**, stating what flows are allowed, who decides access, and who detects and reports breaches.
- **Route every access decision through one small reference monitor**, and keep the trusted computing base minimal, because every component added to it must be trusted and reviewed.
- **Decide whether the problem is confidentiality or integrity**: for confidentiality forbid writing down, for integrity forbid low-integrity input from contaminating or driving high-integrity data and actions.
- **Use mandatory controls such as SELinux, OS integrity levels, or sandboxes to confine each service**, so compromising one does not hand the attacker the others.
- **Make every downgrade or export pass a narrow trusted service** with trusted-path confirmation, content scrubbing, and a log that identifies who released what.
- **Analyse the whole connected system, never certified parts alone**, since feedback, reverse acknowledgement channels, and level spans across links break properties that held per component.
- **Keep cryptographic keys in dedicated hardware**, because covert and microarchitectural channels on shared machines leak enough to steal them.
- **Fit controls to how people actually work** and limit bulk aggregation of individually releasable data, since unworkable rules get bypassed, usually unsafely.

### Red flags

- A "security policy" made of slogans with no statement of who decides access, how it is enforced, and who detects breaches.
- A TCB that keeps growing: every new service, driver or middleware layer gets trusted because the policy cannot accommodate it.
- Labels that only ever ratchet upward, or everything ending up in the most restricted bucket.
- A "one-way" transfer that needs acknowledgements, retries or error messages flowing back, with no analysis of that reverse channel.
- Keys or secrets processed on shared general-purpose hardware next to untrusted tenants.
- Error messages or uniqueness checks that reveal the existence of records the caller may not see (polyinstantiation leaks).
- Composing individually certified components and assuming the result is certified.
- Integrity-only sandboxing presented as protecting confidentiality.
- Downgrade or export paths with no trusted-path confirmation, filtering or audit.
- An AI agent that reads untrusted content and can then call high-privilege tools without an integrity boundary.
- Controls so burdensome that staff route around them with personal devices or consumer services.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| The one-page policy model: assets, levels or types, permitted flows | Labels or types on data and processes; enforcement at a single choke point | Every access path goes through the reference monitor; no bypass exists |
| Whether the problem is confidentiality (BLP-like), integrity (Biba-like), or neither | MAC profile (SELinux, AppArmor, OS integrity levels, sandbox) per service | Low-integrity inputs cannot write to high-integrity stores or trigger privileged actions |
| Separation architecture: shared MLS host or separate system-high systems with guards | Network segmentation, data diode or guard, one-way gateways | Reverse channels (acks, errors, timing) are measured and bounded |
| Trusted subjects and downgrade paths | Narrow downgrade service with trusted-path confirmation, content filtering and audit log | Every downgrade is logged and attributable; filters tested on embedded payloads |
| Covert channel tolerance for the assets at stake | Keys in HSM or secure element; resource partitioning for co-tenants | Channel capacity estimated against the value of the secret |
| Handling of hidden records | Per-level namespaces or "not authorised" responses that do not reveal existence | Probing for existence of hidden records returns uniform responses |
| Aggregation limits | Rate and volume limits on bulk export of individually releasable data | Bulk queries are flagged or blocked; derived outputs are reclassified |

## Security policy, model, target, profile

- Work top-down where you can: **threat model, then security policy, then mechanisms**. The policy is to protection what the specification is to function and the safety case is to safety: its main job is to communicate.
- Reject "policies" made of platitudes ("data available only on a need-to-know basis", "all staff shall obey"). They dodge who decides need-to-know and how, mix approval with content, imply mechanisms without stating them, and leave detection and reporting duties unassigned. Such wording is political: it lets each faction read in what it wants.
- **Security policy model:** the protection properties a system must have, ideally on one page, agreed with the user community or top management, and possibly the basis for formal proof.
- **Security target:** the detailed protection mechanisms a specific implementation provides and how they meet the control objectives. Testing and evaluation work against it.
- **Protection profile:** a target expressed independently of implementation so products can be compared; required for Common Criteria evaluation.
- Usually you pick an existing model and refine it into a target; designing a model from scratch is rarer and harder.

## Classifications, clearances, compartments

- Labels run Unclassified, Confidential, Secret, Top Secret. People get clearances after vetting. The basic rule: read only at or below your clearance, so information flows only upward unless someone deliberately declassifies it.
- Classification criteria crept from lives at risk to economic harm and political embarrassment. Controlled-but-unclassified data accumulated dozens of ad hoc markings before being consolidated (US CUI; UK "Official").
- **Codewords** add need-to-know: you must hold every codeword on a file. A level plus codewords is a security category; with at least one codeword it is a compartment. **Descriptors** carry no handling rules; **caveats** (national-only release) do; international organisation markings can even rank below the national equivalent. Confusing marking schemes cause handling errors.
- Collecting deep personal background on everyone with a sensitive job creates a single, enormously valuable target (the theft of some 20 million US clearance records in 2015).

## The reference monitor and the TCB

- Early time-sharing forced users to switch rooms and machines per level. Fixing one OS bug always revealed another, and the discovery that a command-and-control system was open to Trojan horses restricted it to the highest clearance.
- The 1972 Anderson report concluded: a secure system should do one or two things well, enforced by mechanisms simple enough to verify that rarely change. It introduced the **reference monitor**, a small component that mediates every access decision and can be fully analysed and tested.
- The **trusted computing base (TCB)** is every component (hardware, software, people and procedures) whose correct behaviour suffices to enforce the policy, or equivalently whose failure could break it. Keep it small; every component you add to it must be trusted, reviewed and evaluated.

## Bell-LaPadula (BLP)

- **Simple security property (no read up):** no process may read data above its level.
- **Star property (no write down):** no process may write data below its level. This is the key idea. It stops a Trojan horse, or a buggy program, run by a cleared user from copying High data to where Low can read it.
- BLP assumes malicious and buggy code exist and that staff are careless and some dishonest. It enforces policy independently of users' direct and indirect actions: this is **mandatory** access control, as opposed to **discretionary** control where owners set permissions.
- Given both properties, a system that starts in a secure state stays secure, which allowed formal proofs.

### Standard criticisms

- **System Z** (McLean): add a rule letting anyone ask for any file to be downgraded, and Low reads everything without breaking the two properties. Fix: **tranquility**. Strong tranquility means labels never change; weak tranquility means they never change in a way that violates the policy.
- **High water mark:** start processes low (least privilege) and raise their level as they read higher data. A process inherits the union of labels it has read, and so does everything it writes, including temp files. Consequences: applications must be rewritten; access can be revoked mid-transaction, and revocation is generally unsolvable; data drifts into the top compartment or fragments into thousands of compartments that cannot talk. In practice, compartment labels are moved out of the MLS machinery into discretionary controls.
- **Trusted subjects:** separating levels is easy; controlled interaction is hard. Real systems need components allowed to break the rule (a trusted editor for sanitising a document down a level). BLP says nothing about how to protect them, so they join the TCB unverified by the model.
- BLP does not handle creation and deletion of subjects and objects.

## Evolution of policy models

- **ADEPT-50** (1960s) used an early high water mark with programs as subjects, so it was open to Trojan horses. **Multics** became the template for trusted systems; its evaluation first raised the idea of malware hidden in the compiler, which led to Thompson's trusting-trust paper.
- **Noninterference:** High's actions have no effect on what Low sees. **Nondeducibility:** weaker, Low cannot deduce High input with certainty; too weak, since Low may still be 99% sure. Others: generalised noninterference and restrictiveness; Harrison-Ruzzo-Ullman (creation and deletion); the Compartmented Mode Workstation policy with floating labels.
- **Type enforcement (TE)** and **Domain and Type Enforcement (DTE):** subjects in domains, objects in types, matrices of allowed interactions. More general than BLP and covers integrity too. It supports **assured pipelines**, where each stage talks only to its neighbours, so a guard cannot be bypassed without compromising two stages. Privileges can be bound to code, handling tranquility at execution time. Cost: policy-state explosion. Learning a policy by observing "normal" behaviour then blocking everything else gives little assurance it is the right policy.
- **Role-based access control (RBAC):** rights attach to roles, with rules for granting and delegating role membership; it formalises how organisations already managed access. A context-aware variant adds location and device to the decision.
- SELinux layers RBAC on TE: users map to roles at login, roles to domains, domains to types. Role membership can be dropped when untrusted code runs, so downloaded software cannot write system files.

## The Biba integrity model

- Integrity is the dual of confidentiality: confidentiality limits who reads, integrity limits who writes. Turn BLP upside down: **no read down, no write up**. A high-integrity object must never be contaminated by low-integrity input.
- **Low water mark:** an object's integrity is the lowest level of anything that contributed to it.
- Examples: a medical device whose calibration users can read but not change; a railway passenger information system that reads signalling but cannot affect it; a power dispatch system that sees safety-system state but cannot interfere. Safety engineering expresses similar ideas as safety integrity levels (terminology differs between industries; automotive levels are a hazard-risk metric).
- Windows (since Vista) labels processes and objects Low, Medium, High or System and enforces no write up by default, with the browser at Low.
- Biba has BLP's problems: real systems need trusted exceptions it cannot confine (an airbag on a less critical bus must be able to shut the engine down), and it cannot express goals such as assured pipelines. Windows dropped no read down to avoid constant user confirmation; type enforcement was proposed precisely as a better alternative.

## Historical MLS systems and what they taught

- **SCOMP** (1983): formally verified hardware and a minimal kernel with up to 32 compartments and controlled one-way flows. Used for mail guards (mail passes Low to High only). It was the model for the Orange Book (1985 to 2000) evaluation levels from C1 up to A1, later replaced by the Common Criteria.
- **Blacker** encryption devices combined the plaintext and ciphertext sides under MLS for flexibility; the main lesson was how hard it is to fit administrative traffic into a level-based model (from the 2nd edition).
- **MLS Unix and Compartmented Mode Workstations:** labels added to commercial Unix with few kernel changes; CMWs let an analyst read Top Secret in one window and write Secret in another without accidental downward cut and paste.
- **Purple Penelope (later Sybard Suite):** a high-water-mark wrapper for ordinary office desktops that lets users label output as they wish, but requires confirmation through a trusted path for any downgrade and logs every one. Its stated aim was not to prevent deliberate leaks but to identify who made them (from the 1st and 2nd editions). This accountability-over-prevention pattern suits many commercial settings.
- **Data diodes and the NRL Pump:** one-way transfer between networks. Reliable delivery needs acknowledgements flowing back, so the pump buffers and randomises acknowledgement timing to limit the reverse leak. Running separate single-level systems ("system high") joined by diodes and KVM switches lets each side use cheap commodity components; this is now the dominant architecture.
- **Logistics:** ordinary stores become sensitive when quantities and movements reveal intentions. An RAF logistics system cost about 500 million pounds over ten years amid creeping requirements; when classification rules eased, the remaining Secret data turned out to be static and was moved to a disc in a safe. Check whether the sensitive data really needs to be online.
- **Wiretap systems** are multilevel: targets must not learn of taps, and agencies watch each other. A pure MLS policy is not enough because the equipment itself must resist tampering. In the Athens Olympics case, rogue software abused a mobile operator's lawful-intercept function to tap the Greek Prime Minister and was found only because it disrupted text delivery; the operator was fined 76 million euros. Any built-in interception capability is an attack surface.
- **Military embedded systems:** submarine speed, reactor output and RPM are Top Secret together but instruments must be maintainable in port; some radars hide the speed of classified aircraft from uncleared operators. Expect strange side effects when MAC policies are built into infrastructure.
- **Virtualisation** offers separate machines per level on one box, but device drivers, graphics hardware, cameras and microphones may carry covert channels or be bound to the wrong level; it complements MAC rather than replacing it (from the 2nd edition).

## Mandatory access control today

The future of MAC turned out to be integrity, not confidentiality: it is what stops malware tampering with the platform.

- **Windows:** integrity labels on processes and securable objects; downloaded content runs Low and needs user action to modify existing files. No-read-up and no-execute-up can be set but are off by default, so Low malware can still read your data; consider setting no-read-up on sensitive directories.
- **SELinux:** built on the Flask architecture, which separates policy decisions (a security server in the kernel) from enforcement. Security contexts and identifiers carry type attributes; the server can express RBAC, TE and MLS. Typical use: confine each service so compromising the web server does not give the attacker DNS. Android uses it, which makes it the most widely deployed MAC system.
- **Embedded and industrial systems:** safety systems at the highest integrity level, visible to but not controllable by dispatch; meters observable by billing; executive dashboards observe everything and control nothing. Cars separate powertrain and cabin buses, though researchers in 2010 showed the separation was inadequate.
- Integrity controls alone do not stop malware infecting a Low compartment and using it to attack other machines.
- Current note: the same ideas appear as container and sandbox isolation (seccomp, AppArmor, gVisor, browser site isolation), as one-way gateways in operational-technology networks, and as information flow tracking for LLM agents, where untrusted content (web pages, emails, tool output) acting as low-integrity input must not drive high-integrity actions; prompt injection is a Biba violation.

## What goes wrong

### Composability

- Secure components do not compose into secure systems. Simple information flow, noninterference and nondeducibility all fail to compose once feedback is allowed: a one-time-pad device proven secure in isolation leaks its High input to its Low output if one of its High outputs is fed back to an input. Timing differences can also break composition.
- Without feedback, some formal models do compose, but real systems are full of feedback, feature interactions, rate mismatches (one component flooding another) and components built to different or inconsistent policies.

### The cascade problem

- Evaluation rules limited how many levels one system may span (no single system handling both Unclassified and Top Secret). Connecting two compliant systems through a shared middle level defeats the limit. Check spans across the whole connected network, not system by system.

### Covert channels

- A covert channel is a mechanism not designed for communication that can be abused to signal from High to Low (Lampson, 1973), for example by modulating a shared resource.
- **Storage channels** (filling a disk, sequential process IDs, file locks, last-access times) and **timing channels** (CPU, bus or disk usage) can often be converted into each other (from the 2nd edition).
- Mitigations trade capacity against utilisation and fairness: fixed resource quotas and fixed time-slice shares per level changed rarely; randomised clocks and added noise. Some capacity almost always remains.
- Rule of thumb: about 1 bit per second is the best consistently achieved on general-purpose systems, a defence target. That may be tolerable for keeping large images from leaking but is fatal for cryptographic keys, which is why keys belong in dedicated hardware.
- Modern CPUs leak through frequency scaling (tens of bits per second) and microarchitectural attacks since 2018 (Meltdown, Spectre, Foreshadow) let Low read High memory, not merely receive signals.
- The highest-bandwidth example is a phased-array radar, where the High processor drives transmissions that illuminate the Low target at megabits per second; the code must simply be trusted.
- Application-level covert channels are often overlooked (from the 2nd edition): a register of which professionals a child sees reveals stigmatising social-work contact; an insurer's failure to recall a patient for a routine test revealed a confidential clinic visit; a Trojan in billing code can turn off charges when it sees a trigger pattern. Code review, plus balancing controls in bookkeeping, are the defences.

### Malware

- In 1983 a virus written in eight hours penetrated a system believed to be multilevel secure. If the TCB can be corrupted, malware can hand over the whole system (for example by issuing itself a clearance). Even with the TCB intact, malware can copy itself upward (BLP permits it) and signal down through a covert channel. This created the incentive to tamper-proof the TCB.

### Polyinstantiation

- If Low tries to create a name that already exists at High, refusing leaks the name's existence; allowing creates two objects with one name.
- Separate namespaces per level often solve it for files, but databases are hard: a ship carrying classified cargo looks empty to Low users.
- US practice: High enters a Low cover story alongside the real record. UK practice: Low sees "classified" for the High record. The UK approach is simpler and avoids cover-story mistakes and covert channels but pushes everyone toward the highest clearance. Cover stories still get used to avoid advertising a covert operation.

### Practical problems

- Small production volumes, heavy procurement-driven documentation and testing, idiosyncratic administration, so features often go unused.
- Applications must be rewritten; licence servers get reclassified High and become unavailable to Low (from the 2nd edition).
- **Blind write-up:** BLP forbids acknowledgements from High to Low, so data sent upward disappears; pumps accept a small residual leak instead (from the 2nd edition).
- **Overclassification and label explosion:** new files default to the highest label of any input; components that accumulate every label they see become inaccessible to everyone and get moved into the TCB. **TCB bloat** (memory management, windowing, middleware, databases) raises evaluation cost and reduces assurance.
- Classification is not static or monotone: innocuous stores become sensitive before an operation (so tranquility cannot be assumed); equipment may contain parts classified higher than itself.
- **Downgrading** needs special handling because malware may hide data in an image or document: lossy recompression, scrubbing and reformatting text, or rendering to a bitmap with a log.
- **Aggregation:** single items may be releasable while the collection is not (one satellite photo versus the whole archive; departmental staff lists over years revealing intelligence officers). Unclassified programs on unclassified data can produce classified output (data mining a forum for suspects).
- MLS blocks wanted things too, such as searching across compartments. After 9/11 controls above Top Secret became largely discretionary to permit sharing, and the cost of that was the Snowden disclosures.
- **Obsessive secrecy** is a chronic burden: agencies hoard secrets as bargaining assets. Doctrine friction drives people around controls: unencrypted drone video links to avoid key-management bureaucracy, ministers using a consumer videoconferencing service because the approved terminals could not go home, an official texting from a personal phone because the government one kept failing. Controls that make work impossible get bypassed, usually unsafely.
- A 2004 review found the US classification system unfit for purpose, dominated by distribution channels rather than risk, and recommended flexible purpose-specific compartments, rights management and virtualisation, and transaction-based risk assessment in place of lifetime trust in cleared people.
- Trusted components plus thick guidelines tend to displace critical thought: designers pick a component class and copy its description as the system's security requirements (from the 2nd edition).
- When the rules themselves are secret, staff do not know how to handle sensitive data: a junior tax official posted unencrypted discs containing every child-benefit family's records (from the 2nd edition).

### Where MLS ended up

- Most government systems now run system high, separated at the network level (unclassified, Secret and Top Secret networks; shielded rooms for the top level), joined by guards and diodes, an approach called MILS (multiple independent levels of security). "Browse-down" gateways that allow High users to click but not type on Low websites are ugly compromises that at best prevent honest mistakes.
- Spin-off lessons remain valuable: trusted path (how does the user know they talk to the real system?), trusted distribution (is this the genuine software?), and trusted facility management (is it administered correctly?), and above all that technical mechanisms must be integrated with operational procedures (from the 2nd edition).
- Personal phones defeat military operational security (insurgents tracing soldiers' families; warships trackable through crew social media; one navy easily hacking another's navigation in exercises). Policy that ignores how people actually behave fails.

## Related

- `../../Fundamentals/AccessControl/accessControl.md` — discretionary controls, capabilities, sandboxing and hardware protection that MAC builds on.
- `../Boundaries/boundaries.md` — compartments, the lattice model, BMA and Chinese Wall: flows across rather than down.
- `../InferenceControl/inferenceControl.md` — the aggregation problem in depth.
- `../SideChannels/sideChannels.md` — microarchitectural covert channels, emission security and shielded rooms.
- `../Phones/phones.md` — SELinux and integrity controls in Android.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — Orange Book, Common Criteria and protection profiles.
