---
name: security-boundaries
description: "Multilateral security: controlling information flows across groups rather than down a hierarchy, covering compartments and the lattice model, insider risk from over-broad access, federated access for wildlife-crime data, health record privacy (threat model, the BMA nine-principle policy, role plus legitimate-relationship access, emergency records, resilience of centralised systems, secondary use and consent, ethics), social care and education data, and the Chinese Wall model for conflicts of interest, based on Chapter 10 (Boundaries) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing access control for shared records (patients, clients, customers, cases, students), deciding between a central database and federated records, RBAC with care or customer relationships, break-glass access, audit visible to data subjects, consent and opt-out for secondary use, conflict-of-interest separation, or when the user mentions HIPAA, GDPR health data, FHIR, EHR or EPR, need-to-know, compartments, insider browsing, Chinese Wall, separation of duty or data sharing between agencies."
---

# Boundaries

When information is protected for privacy or confidentiality, the goal is usually not to stop it flowing down a hierarchy but to stop it flowing across between groups: one region's tax files from another region's staff, one patient's notes from the rest of the hospital, one client's affairs from its competitor's adviser. Centralising sensitive data makes it more valuable and gives more people access at the same time, so harms grow faster than linearly with scale. The mechanisms (roles, ACLs, compartments, audit) are standard; the hard parts are getting the policy right, deciding who sets the boundaries, and finding an operator motivated to enforce them. Multilateral security is fox work: understand the application in detail, learn its history of failures, and think adversarially.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Define a record as the set of facts one group may read**, so a subject has several records, each with its own access list, rather than one lifetime record.
- **Grant access by role plus an active relationship**, such as ward, case or client, limited in time, and notify the responsible owner when someone reaches outside it.
- **Let information move from one record to another only when the receiving record's readers are a subset of the source's**, so copying never widens who can see it.
- **Limit what any one person can see and watch administrators closely**, because aggregation raises both the value of the data and the number of people who can abuse it.
- **Log every read and show it to data subjects or peers**, since visible, attributable access deters browsing more than rules alone.
- **Bring the query to the data**, running approved analyses in place and releasing only aggregates, instead of shipping extracts that are called anonymised.
- **Honour one stable opt-out at collection**, covering every secondary use, rather than hiding data from screens while still gathering it centrally.
- **Track conflict-of-interest state with long enough cooling-off periods**, so anyone who saw one company's data is blocked from its competitors in that class.

### Red flags

- One lifetime record per person with a single access context, or "all staff can see all records" justified by convenience or safety.
- Access granted by role alone, with no relationship, location or time limit.
- Administrators or support staff with standing access to everything and no activity monitoring.
- Audit logs that cannot show who read a specific record, or that data subjects cannot see.
- Opt-outs that stop display but not collection, change every year or two, or apply only to some uses.
- "Anonymised" extracts shipped to third parties, especially keeping postcode, birth date or rare attributes.
- Aggregated models, heatmaps or movement predictions published more freely than raw data.
- Metadata (who saw which service) treated as harmless.
- Write access granted across professional boundaries without mapping how the receiving system interprets the data.
- A centralised critical service with no offline mode and shared physical network routes.
- Identity verification by trusting caller-supplied callback numbers.
- Conflict-of-interest rules with no state tracking or too-short cooling-off periods.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Unit of protection: what counts as one record (same set of readers) | Multiple linked records or sealed sections per subject, each with its own ACL | A user with access to one context cannot read another context of the same subject |
| Access rule: role plus relationship (ward, case, client) plus time window | Relationship-scoped queries; expiry of relationships | Access outside an active relationship is denied or raises a notification |
| Break-glass policy | Emergency override with reason capture and immediate notification to the responsible owner | Every override is logged, alerted and reviewed |
| Audit and transparency | Immutable per-record access log; data-subject view of who accessed their data; peer-visible access in small teams | Log entries are complete and attributable; subjects can retrieve their access history |
| Centralise or federate | Federated queries that carry the requester's credentials to the source | No component accumulates every compartment's data in plaintext |
| Secondary use and consent | One durable opt-out honoured at collection; trusted research environment where queries run in place and only aggregates leave | Opted-out records never appear in extracts or query results |
| Aggregation limits | Volume monitoring and alerting on unusual browsing; separate archive for former subjects; honey records | Mass access or access to decoy records triggers an alert |
| Conflict-of-interest separation | Stateful Chinese Wall checks with cooling-off periods | Subjects who accessed one company in a class are blocked from competitors for the period |
| Cross-profession data exchange | Structured, typed messages rather than free-text writes into another system | Edge cases where the receiver could misinterpret input are tested |
| Resilience of central services | Offline operation, local caches, diverse network paths | Failure of the central link does not halt safety-critical work |

## Lateral boundaries

- Boundaries may be **organisational** (one country desk cannot see another's agents), **relationship-based** (a law firm separating clients and partners), a **mix** (medical confidentiality grounded in patient rights but enforced by department), or **volumetric** (a few photos are fine, the whole collection is not).
- Side channels leak across boundaries: billing data reveals that patient X paid a specialist in Y. Treat metadata (who interacted with whom, which service was used) as being as sensitive as content.
- Questions to settle for any boundary: are groups static or dynamic; are they set by law, professional ethics, contract, or by users themselves; what happens when parties dispute the rules or deceive each other; and do different parts of the organisation have different incentives?
- Common mitigation patterns: compartments in intelligence; federated access in coalitions; access limited to the ward or department in hospitals, with patient rights to refuse use beyond direct care; Chinese Walls in finance, plus access only after a recent customer authentication (for example answering security questions on a call).
- Many professions share the same threat model: careless or dishonest insiders. The basic decision is whether to centralise: would you rather face many small traitors or one big one? Professionals generally prefer the former (from the 1st edition).

## Compartmentation and the lattice model

- Codewords predate computers. The Second World War Enigma decrypts were restricted to a small named group, holders could not be put at risk of capture, and any action on the intelligence needed a cover (a spotter plane sent ahead of an attack) so the enemy would not suspect the cipher was broken.
- A classification plus a set of codewords is a compartment; N codewords give up to 2^N compartments, and some agencies have run over a million.
- Compartmentation answers insider betrayals by people who accumulated broad access through seniority or archive work (Ames, Mitrokhin). The Walker spy case shows its limit: ships could be sent anywhere without notice, so every ship carried the same keys, and the whole set was sold.
- **Lattice model:** labels are partially ordered; incomparable labels (Top Secret versus Secret Crypto) allow no flow at all, and every pair has a least upper bound and greatest lower bound. It is essentially equivalent to Bell-LaPadula.
- Mandatory controls make an operating system good at isolation but the real need is sharing: combining data from compartments and downgrading it after sanitisation. Lattice models give little help there.
- One approach computes least upper bounds by rule: data from two Confidential compartments is Secret in combination (from the 2nd edition). Another uses a guard to route material through filters, which makes the filters, not the guard, the real TCB (from the 2nd edition).
- Federated search across compartments sends the query with the user's clearance attached so results are filtered at the source rather than aggregated in one place that effectively holds every clearance (from the 2nd edition).
- After 9/11 the US pushed for sharing and "collect it all". Above Top Secret, controls became largely discretionary and searchable, so a systems administrator (Snowden) could reach many compartments. The CIA Vault 7 leak revealed uncompartmented cyberweapons, shared admin passwords, no user activity monitoring, indefinite retention, and no two-factor authentication on the Top Secret network; the loss went unnoticed for a year.
- Truly critical material gets a separate tier: "extremely compartmented" information, or (in a university) exam papers prepared on machines never connected to a network.

Lessons: limit how much any one person can see; treat administrators as the highest-risk insiders; monitor access; and when information truly matters, air-gap it rather than label it.

## Federated access without a central authority: protecting wildlife data

- Wildlife-crime defenders are a loose coalition of NGOs, rangers and police across mutually suspicious states; there is no central clearance or counterintelligence bureaucracy, and the best poacher is often a former ranger.
- Image-recognition platforms that identify individual animals from tourist photos, camera traps and drones are valuable for science but give poachers targeting data. Rare-plant thieves used citizen-science sites and botanical mailing lists to find specimens.
- Protection needs differ by species and place: hide even one location for rare plants; publish a complete photographic register for tortoises so smuggled "captive-bred" animals can be checked; protect camera-trap data for snow leopards; ban geotagged rhino photos in one country but not another.
- **Abstracted data can be more sensitive than raw data.** Movement models and hotspot maps encode the lore a ranger learns over a decade. Also protect proxies: tracking a predator's prey can locate the predator.
- Protection goal: never give actionable intelligence of the form "species A is likely at place X at time T". Derive access rules separately for recent geotagged sightings, predictive models and photo collections, tunable by species and location.
- Tiered access: core maintainers; a few admins per species and site; hundreds of conservancy staff; thousands of citizen contributors who get only non-sensitive outputs. Assume the public tier contains poachers and the staff tier contains some careless or disloyal people.
- Where formal deterrence is weak, use **peer visibility**: two-dimensional transparency in which everyone in the rhino group, and everyone at a given park, can see who has looked at their records and models. Admin actions are visible to the staff below them. Local, public auditability turns group loyalty into the control.

## Health record privacy

Clinical systems are the richest case study of access control serving privacy, with safety as the main objective and privacy usually subordinate but intertwined.

### Regulation

- **HIPAA (US):** passed after insider abuses (a hospital technician with a former colleague's password harvesting phone numbers of young female patients). The 2000 rules were based on harm from people avoiding care; the 2002 Privacy Rule relaxed them, requiring safeguards for protected health information, allowing disclosure for treatment and payment, consent for other uses, and patient rights to copies. Later rules extended obligations to business associates. Critics: it lets data holders aggregate and broker data, adds cost, and is used as an excuse to be unhelpful (blocking relatives tracing injured family).
- **Europe:** data-protection law sets real boundaries. In I v Finland (European Court of Human Rights, final 2010), an HIV-positive nurse's colleagues read her record; access controls could not prevent it and the audit trail could not show who did it. Staff not involved in a patient's care must be unable to access the record, and patients must be able to opt out effectively from secondary uses.
- Emergency data on a smartcard instead of a readable bracelet can endanger people taken ill abroad or on a plane.

### Threat model

- Poor privacy is a safety issue: people delay or avoid treatment (cancer, mental health, sexually transmitted infections, PTSD among veterans) when they fear disclosure. Anonymous HIV testing more than doubled testing rates among gay men.
- Safety-usability failures in medical systems kill about as many people as road accidents; security vulnerabilities trigger device recalls; and the public tolerates hostile harm far less than accidental risk.
- Insider threats come in three kinds: **targeted** (staff looking up a date, journalists chasing celebrities), **bulk** (selling millions of records as "anonymised"), and **accidental** (lost laptops, misconfigured cloud storage), the last being most reported, sometimes followed by opportunistic attacks.
- **Pretext calls** are the classic vector: someone phones a practice or insurer posing as a clinician with an urgent case (from the 2nd edition). Training staff to always call back on an independently looked-up number, never one the caller gives, exposed about thirty bogus calls a week at one health authority.
- Operational security is hard to embed in care settings: staff focus on care, wards are open, and shared smartcard logins persist because switching users takes seconds (from the 2nd edition). Discarded or stolen PCs with recoverable data have led to blackmail (from the 2nd edition).
- **Scaling law:** the chance of abuse rises with the value of the resource and the number of people who can reach it; aggregation raises both at once. Moving from a receptionist seeing a few thousand records to tens of thousands of staff seeing millions makes abuse likely.
- Centralisation also invites lawful abuse: once records sit in one place, police, immigration and other agencies argue for access (TB patients absconded once health data was used to find illegal immigrants) (from the 2nd edition).
- An early hospital system that showed all lab results to all staff, at clinicians' request for convenience, exposed a nurse's own test to colleagues and became a political scandal (from the 2nd edition).
- Ad hoc measures that help (from the 2nd edition): archive former patients separately and let only admissions staff restore them; plant honey-trap records under famous names to catch browsers; investigate staff who open a record but never bill for treating that patient.

### The BMA policy

- A single lifetime record per patient needed over 60 rules to respect existing ethics. A multilevel scheme (sexual health Secret, ordinary records Confidential, prescriptions Restricted) failed at once: an antiretroviral prescription is both a prescription and an HIV disclosure, and sensitivity is the patient's call, not the state's.
- Define a **record as the largest set of facts accessible to the same group of people**. A patient then has several records.
- Nine principles, in summary:
  1. **Access control:** each identifiable record has an ACL of who may read and append.
  2. **Record opening:** a clinician opens a record listing herself and the patient (and the referring clinician on referral).
  3. **Control:** one listed clinician is responsible; only she may change the ACL, and only to add health professionals.
  4. **Consent and notification:** the patient is told who is on the ACL, of additions and of transfers of responsibility, and consents except in emergencies or by statute.
  5. **Persistence:** nobody deletes clinical information before the retention period ends.
  6. **Attribution:** every access is recorded with name, date and time; deletions are audited.
  7. **Information flow:** data from record A may go into record B only if B's ACL is a subset of A's.
  8. **Aggregation control:** prevent aggregation; warn patients specially if someone being added already has access to many people's records.
  9. **TCB:** a subsystem enforces these principles and is independently evaluated.
- It is strictly more expressive than Bell-LaPadula (information flow plus state) and has more compartments than patients. It was adopted by European medical organisations; similar policies emerged in Sweden, Germany and Canada.
- Compared with the lattice model (isolation without managed sharing) and Chinese Wall (centralised assignment with explicit aggregation control), the BMA model manages flows as decentrally as possible (from the 1st edition).

### Practical lessons

- In practice, hospitals enforced the policy with roles and capabilities: ward nurses see patients on their ward in the last 90 days; junior doctors see their department's patients; senior doctors see anyone, but opening a record outside their department notifies the responsible consultant. The ACL policy captured what doctors said; roles captured what hospitals do; both worked.
- The small-TCB principle failed: practices had to trust all vendor application code, and hospital access decisions depended on an unreliable patient administration system for who was on which ward, so staff got smartcards carrying ward and department credentials instead.
- A national inquiry found about 60 routine NHS data flows unlawful and created a privacy officer in every organisation, a moral hazard: the officer takes blame for policies set by ministers. A later law let controllers call data anonymous if they themselves could not re-identify it.

### What goes wrong

- **Single record, single context:** England's national programme (about 10 billion pounds, the most expensive civilian IT failure) used roles plus a "legitimate relationship" and promised patient-sealed sections that were never built. Receptionists in a psychiatric wing gained access to full case notes because their role needed appointment data. Support multiple security contexts per patient. Current note: FHIR-based apps and US information-blocking rules risk the same all-or-nothing sharing, with data leaving HIPAA once it reaches a consumer app.
- **Emergency care records:** the story that a hospital far away needs your record is mostly false; emergency clinicians treat what they see. A Scottish emergency record exposed 2.5 million people's data to tens of thousands of users, and a doctor was charged with browsing politicians' and celebrities' records. Its "opt-out" only stopped sharing with ambulance crews, not central collection. England's "consent to view" collected everything and relied on clinicians claiming consent. A Dutch insurance database was reachable by alternative healers and taxi firms, and the operator and insurers each blamed the other (from the 2nd edition).
- **Resilience:** centralisation makes failures rarer but larger. A fuel-depot explosion cut both primary and backup links to cloud X-ray storage that ran past the site. Shutting a hospital network during a ransomware worm closed the emergency department because imaging and lab results stopped. Check physical route diversity and plan for operating offline.
- **Secondary uses:** payment databases rarely allow real opt-out. A billion hospital episode records were sold to over a thousand organisations, copied to discs, uploaded to an overseas cloud, and "anonymised" only to postcode and birth date, which made re-identification easy. A wave of later incidents: a tech firm taking 1.6 million hospital records for an app aimed at one condition; an online pharmacy selling customer lists to fraudsters; a GP vendor enabling "enhanced sharing" visible to every one of its customers, including prisons and detention centres; cancer registry data supplied to a tobacco company; a US outsourcing deal giving staff full access to 50 million patients' identifiable records. Lobbying for research exemptions (including market research) is relentless.
- Central systems do have benefits: after Hurricane Katrina, displaced veterans found their notes at any VA hospital. If you must centralise, monitor who actually reads what: one clinician reading every record while peers read a few thousand is a signal (from the 2nd edition).

### The future and what works

- Cloud records and complex outsourcing are inevitable. Interoperability standards (FHIR) describe how systems talk once allowed, but leave access decisions outside; OAuth-style consent grants all or nothing.
- Trust is graded: roughly 80% of people trust doctors with their data, about half trust insurers and pharmacies, 40% researchers, 20% drug companies and 10% tech firms. Most will share for academic research if asked; most object to for-profit use and to having data simply taken. Hospitals that ask for positive consent get it 70 to 80% of the time; large consented cohorts with biological samples exist.
- Campaigners' three requirements: a single, stable opt-out from secondary uses; safety by default so patients do not have to defend their own data, with honest notice when protections fail; and transparency, letting patients see who accessed their record, since even a small fraction auditing deters most abuse.
- **Bring the query to the data:** running approved analyses inside the live record system and taking away only statistics (as a Covid-19 study across 17 million records did) is faster, enforces opt-outs and creates fewer copies than shipping "anonymised" extracts. It is the old library method automated.

### Ethics

- Research ethics grew out of abuses: the Tuskegee syphilis study, Nazi medical experiments, and organ retention without consent. These led to the Nuremberg Code (voluntary informed consent, freedom to withdraw) and the Declaration of Helsinki (independent ethics review, revised repeatedly).
- Debates moved from drug trials to information: whole populations used in research without opt-out, and cheap genome sequencing.
- A defensible data initiative should: respect persons, including their interest in controlling confidential information; respect established human rights; set expectations with the participation of those affected (or a fair sample), with a public account of reasons; and operate under accountable governance that reports failures, including breach disclosure. Do not hide behind this year's guidelines or the bare law.
- Beware ethics washing: organisations that abuse data set up ethics boards to excuse it. The same principles suit cybercrime research and machine learning, where most real controversies have involved health data.

## Social care and education

- A national register of every professional each child had contact with turned out to be unsafe and unlawful, because contact with social work, addiction or sex-work services is stigmatising metadata. It was scrapped along with the health programme and national ID cards; a child-protection case system was also dropped because it made social workers spend more time feeding the system than seeing families.
- Direct write access across professions breaks integrity: a social worker typing "diabetic?" into a GP system was treated as a diagnosis, triggering the whole care pathway in an append-only record and threatening the practice's targets. Design any automated exchange between professions with extensive consultation and edge-case exploration.
- School databases accrete test results, behaviour, poverty and care status; schools add fingerprint readers and classroom CCTV; numerous small cloud providers spread children's data everywhere. A scheme to give every child a named state guardian was struck down and abandoned. Decide whether systems treat pupils as citizens in control or as suspects to be tracked.

## The Chinese Wall model

- Firms advising competing clients (investment banks, accountants, advertising agencies) must prevent conflicts of interest: someone who recently worked for one company may not see papers of another in the same sector.
- It mixes free choice with mandatory control: you choose which oil company to work for; afterwards your access in that sector is constrained. It introduces **separation of duty** into access control (you may do A or B, but not both), so access control becomes stateful.
- Formally, like BLP: a subject may read an object only if every object it has read is in a different conflict class or belongs to the same company; it may write only if it cannot read any other company's data in a conflict class. Tranquility is handled in practice by a cooling-off period.
- New covert channels: a client might infer a competitor's planned bid from a sudden drop in available specialists.
- Practice is often manual: sanitised CVs agreed with clients, managers screening for conflicts, clients checking CVs, and a duty on staff to declare conflicts. For micro-level access (a bank manager reading a rival customer's statements), require a security context such as a recent customer authentication.
- Failure mode: a cooling-off period that is too short. Six months for former ministers is far too little; several years is more realistic.

## Related

- `../MultilevelSecurity/multilevelSecurity.md` — Bell-LaPadula, lattice equivalence, MAC and covert channels.
- `../InferenceControl/inferenceControl.md` — why anonymised extracts fail and what to use instead.
- `../BankingAndBookkeeping/bankingAndBookkeeping.md` — Chinese Walls and customer-authenticated access in banks.
- `../../Fundamentals/AccessControl/accessControl.md` — ACLs, roles and capabilities used to implement these policies.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — pretexting and social engineering of staff.
- `../../Fundamentals/Economics/economics.md` — moral hazard when privacy officers take blame for policies set by others.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — data-protection law, GDPR and state access to data.
