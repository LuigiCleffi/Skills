---
name: security-inference-control
description: "Inference control and the limits of anonymisation: statistical disclosure control (query set size, trackers, cell suppression, k-anonymity, implied-query and maximum-order control, dominance rules, query overlap auditing, perturbation, swapping, random samples), why de-identification fails on rich medical, search, ratings, location and social data, active and composition attacks, differential privacy and its use in the 2020 US census, tactical versus strategic anonymity, privacy and anonymity sets, incentives, consent and trusted research environments, and ethics washing, based on Chapter 11 (Inference Control) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when publishing statistics, dashboards or aggregates from personal data, releasing or selling 'anonymised' or pseudonymised datasets, tokenising identifiers, sharing data with researchers or partners, building analytics, location or telemetry products, training ML models on personal data, or choosing an epsilon, or when the user mentions anonymisation, de-identification, pseudonymisation, re-identification, k-anonymity, differential privacy, aggregation attack, GDPR anonymous data, HIPAA safe harbor or synthetic data."
---

# Inference Control

Removing names does not make personal data anonymous. Anyone with side information can combine harmless-looking answers, attributes or records to infer facts about an identifiable person; the richer the data (medical histories, search logs, ratings, location traces, social graphs) the easier it gets. Classical statistical disclosure controls work only for simple, stable, well-understood releases such as census tables. Differential privacy gives a provable bound, but at a measurable cost in accuracy, and only for specific questions, never for "release the dataset and let people ask anything". Treat any claim that rich personal data has been anonymised with suspicion, prefer bringing approved queries to the data over shipping data to the queriers, and be honest with data subjects about what protection they actually have.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Assume removing or hashing identifiers is not anonymisation**: treat any rich, longitudinal, location, search, or social dataset as personal data and protect it accordingly.
- **Bring approved queries to the data** in a trusted research environment and release only aggregates, rather than shipping record-level extracts to researchers, partners, or buyers.
- **Use a vetted differential privacy library** for statistics answered repeatedly, choosing and documenting epsilon as a policy decision and charging every release against one tracked privacy budget.
- **Assess every release together with all earlier releases** of the same source, because separately safe outputs can be combined to recover individuals.
- **Refuse small and near-complete query sets and their differences**, suppress complementary cells, apply dominance rules, and check that aggregation units never contain only one or a few people.
- **Keep write paths separate from analytics views** and ingest in batches, so users cannot insert or choose records and then locate them in outputs.
- **Treat a model trained on personal data as personal data**, training under differential privacy or on consented data and testing it against membership-inference and reconstruction attacks.
- **Honour one durable opt-out everywhere**, at collection and in all derived datasets and models, and test releases by attempting re-identification with realistic side information.

### Red flags

- "Anonymised" means names, emails or IDs were hashed, encrypted or tokenised, with quasi-identifiers (birth date, postcode, timestamps, locations, rare attributes) left in.
- A consistent pseudonym across a long history (episodes, journeys, ratings, clicks) that lets records be linked.
- Users can insert records that then appear in an analytics or research view.
- An analytics API that answers arbitrary filters with exact counts or averages and only a minimum-count threshold.
- Multiple releases of the same source with different perturbations, or releases computed independently by different teams.
- Aggregation units (feeders, postcodes, blocks, cohorts) that sometimes contain one or a few people.
- Location traces, trajectories or social graphs released at any granularity on the strength of removing identifiers.
- A model trained on personal data shipped or exposed as if it carried no personal data.
- Epsilon chosen without documentation, reset per query, or no privacy budget tracked across releases.
- Opt-outs that must be renewed, that stop display but not collection, or that do not reach derived datasets.
- An ethics board or anonymisation report that substitutes for engineering analysis.
- Raw production personal data copied to development, test or partner environments.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Release model: fixed tables, query interface, trusted research environment, or consented identifiable access | The chosen pipeline; no raw extract path outside it | No alternative export path exists; access is logged |
| Formal guarantee: differential privacy with epsilon and budget, or documented tactical risk assessment | Vetted DP library; budget accounting across all releases | Each release is charged to the budget; epsilon matches the decision record |
| Quasi-identifiers and generalisation rules | Coarsening of dates, places and rare values; dominance and minimum-size suppression with complementary cells | Re-identification test against realistic side information (public records, social media) |
| Linkability | Per-release or per-recipient pseudonyms; no stable cross-dataset identifiers | Records from two releases cannot be joined on identifiers |
| Active-attack exposure | Batch ingestion; separation between write paths and analytics views | Inserted canary records cannot be located in outputs |
| ML training on personal data | Training under DP or on consented data; access control on model endpoints | Membership-inference and extraction tests on the trained model |
| Consent and opt-out semantics | One durable opt-out honoured at collection and in all derived data | Opted-out subjects are absent from every downstream dataset and model training set |
| Non-production data | Synthetic or masked data for development and test | Production personal data absent from lower environments |

## Four waves of the problem

- **First wave (late 1970s to 1980s):** census and structured databases (marks, salaries, bank transactions). Statisticians studied how aggregate statistics leak individual values.
- **Second wave (1990s):** computerised medical records. Stripping names and addresses was insufficient because records are rich and longitudinal. Disputes in the US, UK, Germany and Iceland; repeated scandals when weakly de-identified data were leaked or sold.
- **Third wave (mid-2000s):** search engines and recommender data. Search logs and movie ratings were re-identified; differential privacy (2006) appeared.
- **Fourth wave (late 2010s):** social media, pervasive genomics and commercial location histories. Firms that sell personal data at scale claim tokenised identifiers make it non-personal; journalists routinely prove otherwise (a newspaper followed celebrities, intelligence staff, the President's bodyguards and rioters home from one purchased dataset of 12 million phones).
- There is a persistent gap between what anonymisation can do and what researchers, marketers and governments want to believe. Contracts often go to the most ignorant or unscrupulous supplier. Loose national interpretations of "anonymous" were one reason the EU adopted the GDPR.

## Two ways to release statistics

- **Sanitise once:** prepare and publish a fixed release (sample microdata with identifiers removed, noise added, extreme values suppressed). A rich household in a small village would otherwise reveal its income through the village average.
- **Control queries:** keep identifiable data and decide per query whether to answer (for example the rule of three: never answer from fewer than three subjects).
- Mathematically the two are the same: for given data and privacy constraints only so many queries are safe; you choose them in advance or dynamically.
- **Aggregation attack:** combining low-sensitivity sources yields a high-sensitivity conclusion. A journalist identified many signals intelligence officers from patterns of postings in public service lists; a cover posting fails if the officer is missing from the supposed unit's phone directory (from the 2nd edition).

## Classical theory

- A **characteristic formula** selects a **query set**; the smallest non-empty sets (all attributes or their negations ANDed) are **cells**. A statistic is **sensitive** when its query set is too small. Protection is **precise** when exactly the non-sensitive statistics are released; anything less precise costs utility.
- Much of this theory dates from around 1980, and designers of modern privacy systems keep repeating its mistakes. Read it before building.

### Query set size control

- Refuse queries over fewer than t records, and also over more than N minus t records (otherwise "everyone except the target" works).
- Apply it to differences between queries: average salary of professors and average salary of male professors together reveal the one female professor's salary. Block successive queries on sets K and L where K is a subset of L and the difference is smaller than t.

### Trackers

- An **individual tracker** is a crafted formula that computes a forbidden statistic indirectly; a **general tracker** reveals any statistic. General trackers are usually easy to find when the minimum query set size is under a quarter of the number of statistics and queries are otherwise unrestricted.
- Deciding whether a sequence of queries leaks (query auditing) is NP-complete.

### Cell suppression

- When a published table has a small cell, suppress it, then suppress enough **complementary cells** that row and column totals cannot restore it (Dalenius). With m-dimensional tables, one sensitive cell can force suppressing 2^m minus 1 others, so precise protection rapidly destroys utility.
- Sometimes you can avoid it by reporting rare values (high incomes, rare diseases) only at national level. Suppression may still be insufficient without noise, because bounds (no negative totals) and side information narrow the possibilities.

### Other disclosure controls

- **k-anonymity:** each person is indistinguishable from at least k minus 1 others in the release. It is an operational recipe rather than a privacy property, and fails when all k share the same sensitive value.
- **Implied queries control:** allow a query on m attributes only if all 2^m implied query sets have at least k records.
- **Maximum order control:** limit attributes per query. The limit must be severe: about 33 bits identify any human, and in one study of 1,000 medical records three attributes were safe, four isolated someone, and ten isolated most people (from the 2nd edition). Better, where feasible, reject queries that partition the population into too many groups.
- **Lattice of attribute combinations:** if A with C is sensitive, every superset including both is too; this splits the lattice into prohibited and allowed queries.
- **Dominance rule:** do not publish a statistic where n or fewer contributors make up k% or more of the total. Report extreme values only nationally (one prescribing system kept HIV drug sales out of local figures, since some counties had a single patient).
- **Query overlap (audit-based) control:** refuse a query that, combined with what this user already knows, reveals a sensitive value. It fails in practice because the computation grows, often exponentially, over time, and because users collude, register twice, or get compromised later.

### Randomisation

- **Perturbation:** add zero-mean noise. It hurts small samples, exactly where protection is needed, and barely affects large ones that query-size control already handles.
- **Controlled tabular adjustment:** replace sensitive cells and readjust others so totals still add up.
- **Random sample queries:** compute every answer from a random sample of fixed size, with the sampling seeded by the query so answers are repeatable. Works when correlations are strong enough for small samples.
- **Swapping:** exchange a fraction of records with similar households elsewhere.
- Before 2006 all of these were ad hoc; differential privacy now says exactly how much noise buys how much protection.

## Why classical controls break

- **They suit narrow cases.** A drug-prescribing analytics service replaced doctor names with letters, but sales reps could recognise a doctor from her holiday dip and her partner's matching rise. Reporting each doctor's share per drug, randomly dropping doctors and shifting weeks fixed it. This worked because the application was well defined, the data not too rich, and queries simple and stable. A court then accepted that robust inference controls can take statistics outside data-protection law (in Britain at least).
- **Privacy mechanisms do not compose.** Years later a competing service published the same data perturbed differently, and a firm with both could sometimes recover individual doctors' behaviour. Two "safe" releases of the same source can be unsafe together.
- **Internal context:** users of research databases are often clinicians who can see parts of the underlying records (from the 2nd edition).
- Assess real releases with re-identification attempts by capable people, just as cryptographic algorithms earn trust only by surviving attack (from the 2nd edition).

### Active attacks

- If users can insert records, they can create a group containing the target plus their own fake records, or insert a known record and watch where it appears. A proposed Icelandic research database replaced names with an encrypted national ID, so anyone could enter a trivial prescription for a public figure and see the encrypted ID surface in the research copy seconds later. Linking to public genealogies would identify people by the shape of their family tree. Courts eventually required opt-in rather than opt-out.
- Countermeasures: add records in batches; at the extreme, partition records into groups answered all-or-nothing, which amounts to publishing fixed tables (from the 2nd edition).
- **Chosen-drug attack:** a party that controls metadata (a drug company setting prices) can choose values that make the resulting spending equations easy to solve and reveal which patients receive which drug (from the 2nd edition).

### Rich medical data

- Epidemiologists need to link episodes over a lifetime, which makes de-identification far harder than releasing single episodes. Countries responded with small query-size limits plus restricted access for cleared statisticians, strict usage controls on inherited registries, and replacing systems at regulators' insistence.
- Date of birth plus ZIP code identifies about 69% of US residents (Sweeney), and a governor's medical record was identified from "public use" hospital data. A widely cited public-health study of 50 homes allowed 25% of participants to be named and 28% located, and coarsening birth years still left some identifiable because of side information like housing type. Postcode plus date of birth identifies about 98% of UK residents, since UK postcodes cover around 30 buildings.
- An encrypted patient identifier does not help when public facts (a politician's hospital visits on known dates) pick out the record, after which the whole history follows. Detailed conditional queries (a woman of a given age with two daughters of given ages, one sharing her skin condition) single out one person among millions, and researchers legitimately want such fine queries.
- Data collected under promises of anonymity (including HIV data) has been deliberately re-identified later. Hospital episode data were sold to over a thousand organisations, loaded into an overseas cloud and used by actuaries to price insurance; the legal fix limited use to "benefit to healthcare" and made people who had opted out do it again. Opt-outs should not have to be renewed.
- Some people object to research uses for reasons other than privacy (religious objections to certain drug research); consent covers purpose, not only identity.

### Preferences and search (third wave)

- A search company released 20 million queries from 657,000 users with numbers in place of names; journalists identified people from what they searched. Search and clickstream data reveal thoughts and intentions.
- A video rental service published 500,000 subscribers' ratings for a prize contest; researchers re-identified people by matching against public reviews. The long tail makes tastes outside the top hundred titles nearly unique.

### Location and social (fourth wave)

- Four cell-tower locations generally identify a person; modern app location data is accurate to metres (GPS and Wi-Fi) and is sold to marketers, private investigators and bounty hunters, often tied to advertising identifiers. A foreign intelligence service could find staff at a defence ministry who visit particular clubs and follow them home. Commercial purchase is far easier than a warrant.
- Four social-network likes predicted sexual orientation and around sixty predicted personality traits, politics, religion and substance use; this led to industrial-scale harvesting for political campaigning. Behavioural targeting earns publishers only about 4% more than contextual ads, so banning it may be feasible, though platforms resist.
- A transport authority released a billion "anonymised" card journeys; people found their own card from one or two trips, then their companions, then legislators via their travel passes and posts. Even with times truncated to the day, four locations identified over a third of travellers.
- Social graphs can be matched against each other, so anonymised call records are re-identifiable against a friend graph. Call patterns reveal personality (extraverts call more).
- A hospital gave a tech firm all 1.6 million identifiable patient records for an app about one condition, without consent; the regulator reprimanded the hospital but did not order deletion, and the data later moved to the parent company despite assurances.

## Differential privacy

- Reconstruction attacks (Dinur and Nissim, 2003) show that if many queries return approximately correct linear functions of private data, linear algebra recovers the database; no clever trackers needed. If you will answer many queries, you must add enough noise.
- **Definition:** a mechanism is epsilon-differentially private if, for any two databases differing in one person's record, the probability of every output differs by at most a factor of about e^epsilon. No single person's presence changes results much, whatever the attacker's computing power or side information. Calibrate noise to the query's sensitivity (Laplace noise for sums); guarantees compose, so you can track a total **privacy budget**.
- **Epsilon is a policy choice.** Small values give strong privacy; very large values amount to publishing raw data. Set it deliberately, document it, and account for every release against the budget.
- **The 2020 US census** is the large-scale test. A reconstruction of the 2010 census from its published tables recovered all variables correctly for about 38% of the time, covering just under a fifth of the population, in about a month on four servers. Swapping protected only the swapped households, and exact block population counts were a weakness.
- The census design builds a noisy national histogram and then works top-down through states, counties, tracts and blocks so that each level adds up (needed for redistricting). This is far more accurate than adding noise block by block: national figures are nearly exact and counties better than blocks. Consequences: sub-totals no longer add up exactly and must be explained; awkward joins (children in households headed by a single man) need care; edge cases (do not turn a prison into a dormitory) need special handling; but suppression and side-information enumeration are no longer needed, and error statistics can be published. An economic analysis of statistical benefit against identity-theft cost suggested epsilon between 4 and 6.
- Differential privacy clarifies the limits rather than removing them: it explains precisely why detailed research data and individual privacy cannot both be fully satisfied.
- Current note: Google's, Apple's and other open-source differential privacy libraries (for example OpenDP) now exist; use a vetted library rather than implementing noise yourself, since floating-point and sampling bugs have broken naive implementations.

## The gap between law and practice

- Regulators have usually sided with data users except just after a scandal, are overwhelmed and conflicted, and are often captured. Guidance has been spun as "data sharing" and has shifted the burden of proof onto objectors.
- A leading 2009 legal paper made the computer-science consensus plain to lawyers: re-identification is often easy, the binary "personal or not" distinction is broken, and claims such as IP addresses not being personal data do not hold.
- **Privacy set:** the people you do not want to know a fact about you, typically 100 to 200 family, friends and colleagues; for a celebrity, everyone, and anyone can suddenly become a target. **Anonymity set:** the people you could be confused with. Differential privacy keeps the anonymity set large; tactical methods estimate whether data users overlap your privacy set. For fraud and phishing, the anonymity set matters, since anyone who can link your identity to context can impersonate you.

### Tactical anonymity and its problems

- Risk-based frameworks (such as the UK anonymisation decision-making guidance) judge re-identification by plausible intruder scenarios and institutional context, treat anonymisation as a process with a limited lifetime, and avoid the word "anonymised". This is **tactical anonymity**, unlike the **strategic anonymity** engineered into the census. Such frameworks dismissed differential privacy as extreme, but they are what a regulator will measure you against, and they contain sensible practical advice where data and environment are well understood.
- Example: a mobile operator sells origin-destination journey matrices with an opt-out and per-device pseudonyms under a slowly changing key. Cell towers are trivially identifiable, so someone in a four-house hamlet has a tiny anonymity set; an activist with a contact in the council could target staff of a controversial employer at isolated homes.
- **Scale breaks it.** Schema-less data lakes on multitenant clusters hold everything from every subsidiary, so nobody knows the linkage risks. Developers, testers, academic partners and data-product buyers all want live data. Tokenising on ingest removes obvious names, but noise does not work on trajectories, and location data can be re-identified creatively (photos of celebrities getting into taxis).
- **Machine learning makes it worse.** Models trained on data you do not understand behave in ways you cannot explain: insurance pricing that discriminates by neighbourhood, language models absorbing prejudice. A model trained on personal data can often recognise those people again, so a trained model is not anonymous. "We only target ads, we do not sell data" is no defence: an oppressive state can target ads at a persecuted group and harvest whoever clicks.
- Self-regulation means **adverse selection**: the least careful supplier promises the most. Organisations often realise the problem only after trouble and avoid experts because knowing more makes fixing it costlier. The security economics of anonymisation are dreadful.

### Incentives

- Imperfect de-identification still deters casual browsing and some predatory uses, but it can also embolden misuse. Judge carefully whether the good should yield to the best here.
- Imperfect protection can still prevent **mission creep** (from the 2nd edition): if only a few percent of patients can be re-identified, and only with effort, a lender may find medical data not worth using for loan decisions. Even rudimentary de-identification would have stopped diabetes registers being misused as an unsafe clinical messaging channel. Unlike weak encryption (which flags interesting traffic and can be worse than none), weak statistical protection usually beats none.
- Privacy follows who pays for care. A patient paying a therapist directly gets aligned incentives; employer-funded or state-funded systems centralise data for management and conflict with doctors and patients. Insurers treat claims data as strategic assets and rarely delete it (from the 2nd edition). Anonymity claims can mask these conflicts but no technology resolves them.
- Sensitivity is hard to predict: some people with HIV are open about it, while others prefer self-checkout with a loyalty card over buying hygiene products at a counter (from the 2nd edition). Let data subjects, not designers, define what is sensitive.

### Alternatives that work

- **Weak anonymity plus access control:** researchers work in a secure enclave or under a licence with non-disclosure, use restrictions and a ban on re-identification attempts. Robust if done competently (decent security engineering), honestly (no pretence the data are not personal), and lawfully (honouring opt-outs).
- **Explicit consent** is the gold standard: it gives full data access, motivated participants and better clinical information. A motor-neurone disease research network shares identifiable data across a dozen countries, including across wartime and very different privacy laws; large consented cohorts with biological samples follow participants for life. Consent still depends on strong security, because it is given on condition that only researchers see the data.
- **Bring queries to the data** in a trusted research environment and release only aggregates, ideally with differential privacy.
- **Ethics review** by someone independent of the researcher is required either way.

### The dark side

- Ethics processes shield researchers and institutions rather than data subjects: following "industry standard" process defeats negligence claims, and documented approval rebuts wrongful intent. Ethics boards proliferate for AI projects and can be window dressing. Ethics washing and data abuse go together.
- Advertised privacy mechanisms can distract from abuse of the underlying data. Census confidentiality was suspended to help intern Japanese Americans (a single official released block-level and individual data); censuses were used elsewhere to target aliens, conscription and internment, and to round up Jews; security services kept back-door access for decades; and a political consultancy obtained covert census access to help governments win elections. Plan for the custodian as a single point of failure.
- A smart-meter privacy plan promised feeder-level aggregation, yet about 1% of feeders serve one house and nearly 3% serve three or fewer. Check aggregation units for tiny groups.
- Sector rules have gaps: HIPAA covers providers, plans and clearinghouses but not employers, lawyers, universities or many tech firms; opt-outs and advertised de-identification may be ineffective; more organisations than expected hold identifiable data.
- Current note: federated learning and synthetic data are now marketed as privacy solutions; neither guarantees privacy unless combined with formal protections such as differential privacy and tested against membership-inference and reconstruction attacks.

## Related

- `../Boundaries/boundaries.md` — health record secondary use, consent and trusted research environments in context.
- `../MultilevelSecurity/multilevelSecurity.md` — the aggregation problem in classified systems.
- `../MonitoringAndMetering/monitoringAndMetering.md` — smart meters and the privacy of metering data.
- `../NewDirections/newDirections.md` — machine learning, privacy technology and surveillance.
- `../../Fundamentals/Economics/economics.md` — adverse selection and the economics of privacy.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — GDPR, data-protection regulators and state access to data.
