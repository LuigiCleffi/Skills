---
name: security-banking-and-bookkeeping
description: "Integrity-first security for money and records: double-entry bookkeeping, Clark-Wilson, internal controls (dual control, functional separation, prevent-detect-recover), insider and executive fraud, SWIFT, ATMs and PINs, card and EMV fraud, fraud engines, online banking, SIM swap, push payment fraud and open banking, based on Chapter 12 (Banking and Bookkeeping) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when building ledgers, payments, wallets, payouts, refunds, maker-checker approvals, fraud scoring, card or PIN handling, transaction signing or audit trails, or when the user mentions double entry, reconciliation, separation of duties, PCI DSS, SOX, EMV, 3DS, chargebacks, SWIFT, BEC, mule accounts or PSD2."
---

# Banking and Bookkeeping

Money systems care about integrity and accountability far more than confidentiality: records must balance, must not change once made, and must be good enough as evidence that neither staff, customers nor the institution can cheat each other or falsely accuse one another. Treat any system that moves value as a bookkeeping system first. Make every movement a balanced, attributable, append-only entry; split authority so that fraud needs collusion; detect fast and recover vigorously where prevention is weak; and design the evidence so that it survives scrutiny by a hostile expert. Expect most losses to come from insiders, procedural gaps and careless implementation rather than broken cryptography.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Record every movement of value as a balanced, attributable, append-only journal entry**, and enforce that invariant in the data layer, not only in the interface.
- **Split authority so that fraud needs collusion**: the maker never approves, user administration stays apart from approval, and the rule is checked at approval time.
- **Weight prevent, detect, and recover per money flow**: strong prevention where discovery comes late, daily balancing and fast alarms where it comes early.
- **Treat contact, payee, limit, and credential changes as money-moving actions**, with the same audit trail, and dual control for credential reset.
- **Reconcile against independent external sources** such as bank statements, physical counts, and third-party confirmations, because balanced books can still describe assets that do not exist.
- **Make a second factor show and bind the payee and amount** it approves, and add friction and out-of-band checks for first-time payees or changed bank details.
- **Design records and logs as evidence a hostile independent expert can examine**, so neither the institution nor its customers can win a dispute on the system's say-so.
- **Keep the list of fully trusted people short and known**, log and review privileged and emergency access, and enforce holidays and job rotation.

### Red flags

- Balances stored as mutable numbers updated in place, with no journal, no double entry and no reconciliation job.
- One role or service account can both create and approve a payment, payee, limit change or credential reset.
- Separation of duties enforced only in the UI while the database or admin API allows direct edits.
- No audit trail for address, phone, email or payee changes.
- Break-glass or production access granted without logging and review.
- Second-factor codes that authorise an opaque action instead of showing payee and amount; SMS as the only factor for high-value transfers.
- Nonces or "unpredictable numbers" from counters, timestamps or weak RNGs; security flags exchanged unauthenticated.
- Field-specific decline messages and no velocity limits; stored CVVs or PINs; keys copied to laptops or memory sticks.
- Fallback paths (stripe, offline, legacy API) that skip the strong check.
- Records treated as conclusive in disputes; logs that customers' experts cannot examine.
- Reconciliation only internal, never against bank statements, inventory counts or third-party confirmations.
- Instant irrevocable payouts to new payees with no friction; payment details accepted from email.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Ledger model: double entry with an append-only journal and the invariants each posting must preserve | Posting service that rejects unbalanced or unauthorised journals; no update or delete on journal rows | Property tests that every posting sums to zero; tests that direct writes are rejected |
| Which actions need dual control and which need functional separation, with thresholds | Maker-checker state machine with pending approvals; checker cannot be the maker | Tests that the creator cannot approve, that role changes do not let one person do both, that the checker cannot alter payee or amount silently |
| Prevent-detect-recover weighting for each money flow | Daily reconciliation jobs (internal and against external statements); alerts on imbalance | Tests that seeded discrepancies raise alerts; review of who receives and acts on them |
| Audit trail scope and retention, including non-monetary changes | Tamper-evident log of who, what, when, before and after, for payees, contact details, limits and credentials | Tests that each sensitive change writes a log entry; review that logs are exportable for independent examination |
| Transaction authentication for high-risk payments | Second factor that binds and displays payee and amount; no SMS-only for high value | Tests that a changed payee or amount invalidates the code |
| Friction for first-time and high-value payouts | Confirmation of payee, cooling-off delays, out-of-band confirmation of changed bank details | Tests that a new or changed payee triggers the checks |

## Bookkeeping as a security mechanism

- Double entry controls agents the owner cannot watch: each transaction posts an equal debit and credit, so the books sum to zero and nobody can create money, only move it visibly.
- Balance each unit (branch, drawer, ledger) separately so discrepancies localise, and reconcile physical counts with the ledger daily.
- Core banking keeps an account master file, ledgers for assets in transit, journals of unposted channel transactions, and an audit trail. Real-time posting spreads errors and frauds faster than overnight batches, but the zero-sum check still applies.
- Separation of duties in the user interface is not enough. If all ledgers are views over one database, anyone with a database editor or physical access bypasses the controls. Put the invariant in the data layer and restrict direct write paths.
- Small gaps are found and exploited: a bank that did not audit address changes let a clerk change a customer's address, order a card and PIN, and change it back. Audit every change to contact details, payees, limits and credentials, not just money movements.
- Keep development and production separate: different teams own different subsystems, internal audit reviews code, a separate team tests it, and production runs only approved builds. DevOps strains this; compensate with review gates and audited deployment.

## The Clark-Wilson model

- Clark-Wilson: constrained data items (CDIs) change only through certified transformation procedures (TPs) that preserve an invariant such as balance; integrity verification procedures (IVPs) check them; special TPs turn unconstrained input into CDIs; every TP logs enough to an append-only record to reconstruct it; access is by (user, TP, CDI) triples enforcing separation of duty; users are authenticated; only security officers change authorisations.
- Map it directly onto code: ledger tables are CDIs; posting functions are TPs that reject any unbalanced journal; reconciliation jobs are IVPs; input validation and onboarding are the UDI-to-CDI step; an append-only event log is the audit CDI.
- The model is stateful, unlike Bell-LaPadula: dual control needs pending, partly approved transactions waiting for a second approver. Design that state explicitly instead of forcing everything into one atomic call.
- It preserves invariants, not correctness. Balanced books can still have paid the wrong account. Add checks on meaning (payee confirmation, reconciliation with external statements).
- It does not say what an appropriate separation-of-duty policy is; that is the hard, still pre-scientific design problem.
- A security officer who can create users can create two fake managers and approve a payment alone (from the 1st edition). Separate user administration from transaction approval and audit the administrators.
- Watch tranquillity: someone about to be promoted to approver could both create and approve the same transfer. Enforce rules such as "may approve only if not the creator" at the time of approval, not the time of role assignment (from the 1st edition).

## Designing internal controls

- Two forms of separation of duty:
  - **Dual control (multi-party authorisation):** two or more people must act together, as with a bank guarantee that no single manager may issue. Use it where detection is slow and recovery hard.
  - **Functional separation:** different people act at different points on the transaction path (requester, purchasing, goods-in, accounts matching invoice to order and receipt, payment signer), followed by statements, management review, audit and legal recovery.
- Think in terms of prevent, detect, recover, and weight the three by the application. Bank guarantees need strong prevention because a forged one is discovered only when the loan defaults. Cash drawers rely on detection: count every day.
- Prefer functional controls along the transaction path over shared control alone: they separate know-how as well as access. The catch is that they live in application code, so they are proprietary and less tested than operating-system mechanisms; test them as security code.
- Dual control is hard to complete: interfaces are single points of failure, split administration is tedious, approval state conflicts with atomic transactions, DevOps concentrates trust, emergencies need break-glass access, and top engineers outsmart auditors. Log privileged and emergency access and review it.
- Accept that some engineers can always commit fraud (for example, by adding a payment to a queue). What catches them is balancing alarms within a day or two and money-laundering controls at the receiving bank. Keep those back-end controls strong.
- Expect a few dozen people in an organisation who simply must be trusted (CEO, chief dealer, senior administrators). Know who they are, keep the list short, pay them well and watch them discreetly. As Anderson puts it, "a trusted person is one who can damage you"; keep asking who can damage you, and how.
- Match controls to culture and the compliance budget: controls embedded in normal work survive; detached rituals decay or outlive their purpose. Present controls as protection against blackmail and coercion. Enforced holidays without system access and job rotation expose frauds that need constant tending.
- Dual control breaks at organisational boundaries: new cheque-processing machines made banks ignore two-signature rules, and two parties' dual-controlled records can simply disagree.
- Work top-down (from feared losses to causes and controls) and bottom-up (from failures such as a blackmailed employee to consequences), and remember operational risks beyond the accounts.
- Compliance regimes (SOX, GLBA, HIPAA, PCI DSS, GDPR, COSO, COBIT, ISA 315, ISO 27001) shape the work, but auditors push generic checklists, some harmful, such as forced monthly password changes. Base controls on real risks and document why.
- No policy is fully complied with; workarounds create holes, so design controls people can follow. Keep error rates low, because every manual correction path is a fraud path, and remember that sensitive transactions (guarantees, address changes, suspense postings) often look harmless (from the 2nd edition).
- Earn influence by improving the business (cheaper password reset, fewer false fraud rejections). Never declare a system foolproof: a zero prior means no evidence will change minds.

## Insider and executive fraud

- Most theft from companies is by insiders, and automation makes incidents rarer but larger. Banks historically dismissed about 1% of staff a year, mostly for small embezzlement; no one could predict who would go bad.
- Random allocation of customers to call-centre staff, step-up questions, and bans on phones and paper on the floor reduce staff data theft.
- Named cases and lessons:
  - A gangster used corrupted bank staff to pick rich business customers, phoned them as the bank, and had them compute second-factor codes that released payments he had queued. Codes must show what they approve.
  - A password-reset clerk changed a corporate customer's password, enabling a large overseas transfer. Credential reset is a money-moving function; give it dual control.
  - Spear-phishing two clerks' PCs replaces corrupting two clerks; uniform, unpatched desktops make it easy. Dual control assumes independent endpoints.
  - A clerk cycled frauds through suspense accounts, re-posting before the three-day investigation rule fired; it worked because mandatory holidays were not enforced (from the 2nd edition).
  - A clerk invented a whole fictitious school with payroll; it surfaced only when two records disagreed on the number of schools. Cross-check counts across independent sources (from the 2nd edition).
- The largest frauds involve senior insiders, by negligence (Barings) or design (Equity Funding's fake policyholders, Maxwell, Wells Fargo's unauthorised accounts). Internal audit serves management and external audit serves shareholders, both weakly.
- Mandated monitors find a minority of corporate frauds; employees, regulators, analysts and journalists find much of the rest because they know what is going on. Protect and reward whistleblowers, and make reporting channels easy and safe.
- Executives avoid evidence that stars are crooked or that their systems are wrong; risks managers will not face, they cannot control.
- The UK Post Office Horizon case: a buggy branch accounting system charged sub-postmasters for shortfalls they did not cause; many were ruined, some jailed, and the court found the system was not robust. Never let "the computer says so" stand as proof; design systems and logs that independent experts can examine.
- Technical debt makes legacy ledgers fragile (a botched upgrade locked millions out for weeks) and replacement risky.
- Check ecological validity: books can balance while the assets do not exist. McKesson and Robbins (fictitious inventory), the salad oil scandal (tanks of water), and Wirecard (missing billions, with auditors accepting screenshots instead of bank confirmations) all show that internal consistency proves nothing about external reality. A blockchain gives consensus on records, not proof that the underlying assets exist. Reconcile against independent external sources.
- Control maintenance needs a senior owner, regular review, and reporting from experience including controls that get in the way. Ask staff directly how they would defraud the company.

## Interbank payments

- The telegraph era already posed every e-commerce trust question and answered it with intermediaries; manual test keys were cryptanalysable, lacked dual control and caused re-keying errors.
- SWIFT design lessons: the network operator must not be able to forge payments, so banks exchanged MAC keys bilaterally (two components by separate routes); independent logs at several processors give non-repudiation judges understand; confidentiality is a separate optional layer; enter, check and authorise roles plus daily reconciliation give dual control.
- A checker who can alter payee and amount turns three-person control into two-person control; protect the interface code too.
- Later weaknesses: an attackable standardised MAC, trust centralised in a certification authority, export-weakened keys that were factored, and government bulk access to the message stream.
- Real attacks target the surrounding process. Correspondent balances, credit limits, manual release of large payments and anti-laundering filters catch most injected payments at cash-out. The 2016 Bangladesh Bank theft compromised the bank's own SWIFT gateway; manual review at the correspondent stopped most of it.
- Procedural frauds: a consultant reused an internal authorisation code over the phone (dual control failure at an interface); a manager exploited a dual exchange rate; forged guarantees escape balancing controls because no cash moves at issue time.
- If bent programmers could easily reach money launderers, the implicit separation between those who can hack the queue and those who can get money out would collapse (from the 2nd edition).

## ATMs and PIN processing

- ATMs launched commercial cryptography. Classic IBM-style PINs derive from encrypting the account number under a PIN key, decimalising and adding a customer offset.
- Key rules: clear PINs and PIN keys exist only inside secure cryptographic devices (HSMs, ATM crypto modules); cards and PIN mailers are produced in separate facilities and mailed days apart; terminal master keys are entered as components by separate custodians; PINs are translated between keys inside HSMs as they cross networks and switches.
- Switches are trusted and fail badly about once a decade.
- Doomsday happened: a bank PIN key copied to a memory stick during a data-centre move led to tens of thousands of frauds and reissue of every card. Treat key ceremonies, key copies and destruction as audited, witnessed events.
- Causes of phantom withdrawals: processing errors (duplicated debits after retries when a server forgot open transactions, transactions posted to the wrong account); cards and PINs stolen from the mail (fixed by activation); dishonest or negligent staff.
- Design blunders: an encrypted PIN on the stripe not bound to the account number; full card numbers on receipts; a test-dispense code printed in a manual; default passwords letting anyone reset note values; PINs reissued to walk-in strangers; card-trapping loops, skimmers, fake terminals, jackpotting malware; back ends that fail open.
- Lessons the designers drew: they worried about clever criminals when the real risk was that implementers could not use the security mechanisms correctly; and they did not ask which attacks could be industrialised. Prioritise attacks that scale, and make security APIs usable by ordinary developers.
- Liability drives security. Where the bank must refund disputed transactions unless it proves customer fraud (US Regulation E, after Judd v Citibank), banks take care and abuse stays small. Where banks claimed infallibility, customers were disbelieved and even prosecuted (the Munden and Badger cases). If a system is to provide evidence, it needs non-repudiation that withstands hostile experts, not just dual control; ask who has the motive to produce good evidence (from the 1st edition).

## Card payments

- Authorisation (now) and settlement (days later) are separate flows through acquirer, scheme and issuer. Payment networks have strong network effects, so new schemes take years and then take off.
- Card fraud moved from stolen cards (hot lists, floor limits) to stripe counterfeits, card-not-present fraud (liability pushed to merchants via chargebacks), CVVs, skimming, collusive merchants, organised underground markets and pre-issue fraud (stolen mail, applications in others' names, social-engineered replacements).
- Fraud is cyclical and the most elaborate technology is not always best: France's early chip cards cut domestic losses but pushed fraud cross-border, while Spain's zero floor limits (everything online) did as well or better (from the 2nd edition).
- Online, interception mattered less than phishing and merchant breaches; TLS does not stop phishing. PCI DSS bans storing CVVs and PINs and requires basic hygiene but gives little liability cover; breach disclosure laws and chargebacks motivate merchants (around 10% chargebacks can cost card acceptance).
- Progressive guessing: attackers enumerate expiry, CVV and address digits across merchants that each check different fields. Central velocity monitoring stops it; return uniform failure responses.
- Credential stuffing reuses leaked passwords across sites; it drove 3D Secure. Early 3DS enrolled users during shopping, allowed easy re-enrolment, and taught customers to type bank secrets into unfamiliar domains.
- SET failed despite sound cryptography: merchants still wanted card numbers, the PKI was expensive, and customers lost their chargeback rights. Design for every principal's interests, not just your client's (from the 1st edition).

## Fraud engines

- Use anomaly detection and known-abuse detection together. False positives are the main problem: at tens of thousands of transactions a second, even 0.1% floods support.
- Signal engineering matters more than the classifier: curate dozens of threat signals (bad IPs, many logons per address) and quality signals (old card with good history), update them continuously, and integrate the engine with human response.
- Shared intelligence works: a hot-ATM list fed by declines across many banks kills batches of stolen cards within a few attempts.
- Place fraud control with someone who gains from accuracy. Marketing values a lower false-positive rate as extra sales; a finance owner sees only cost.
- Tesco Bank's 2016 loss came from ignoring a scheme warning and weekend procedures that could not cope; the fine was for control and response failures.
- Purchase profiling beats offender profiling; reward staff who catch bad cards; answer suspect orders with "out of stock" rather than "card declined" so you do not become a card-testing oracle; watch for many logons from one IP as a sign of real-time relay phishing (from the 2nd edition).

## EMV chip and contactless

- EMV is a construction kit; options and combinations can be secure or not. Scheme switch rules constrain it in practice.
- Static data authentication (no card key, clear PIN to the card) enabled stripe fallback fraud, tampered and supply-chain-modified PIN pads that certification failed to stop, and offline cards that accept any PIN.
- The cardholder verification method list was not authenticated, so a middle device could downgrade it. Relay attacks work but are hard to scale.
- Liability shifts let banks blame customers ("chip and PIN was used"), fraud rose, and fraud reporting rules hid losses. Distrust statistics compiled by those who bear no cost.
- iCVV and channel separation make chip, stripe and printed CVVs differ. DDA adds a card key pair and encrypted PIN; CDA signs the transaction, binding PIN-verified status to it.
- The No-PIN attack: a middle device told the terminal the PIN was verified and the card that signature was used, because the issuer-proprietary verification flag was not checked. Criminals built it into stolen cards. Authenticate every security-relevant flag end to end and check it.
- The pre-play attack: terminals generated "unpredictable numbers" with counters or stuck bits, and the specification tested only that three values differed. Whoever holds a card briefly can precompute future valid cryptograms. Nonces for freshness must come from the verifier, or be truly unpredictable, and must be tested properly.
- Cards hide how much purchasing power someone carries; consider vulnerable users when selling regulated or addictive products.
- Contactless relies on transaction limits, with tokenisation and secure elements adding complexity. Found problems: limits bypassed by posing as a phone, unauthenticated phone-terminal flags, currency limit failures, stripe data over contactless, double charging and card collision. Software PIN on commodity phones works because the phone never sees the card data.

## Online banking and push payments

- Early home banking was safe because it allowed only payments to pre-nominated payees. Abolishing back-end limits when moving to the web opened the door to phishing (from the 2nd edition).
- Phishing became an industry: specialist malware writers, botnet operators, cash-out gangs and mule recruiters. Take-down services and fast flux fought it. The decisive factor was asset recovery: banks that froze mule accounts fast lost little; one slow bank lost almost all of a year's UK phishing losses. Mules are often victims too (from the 2nd edition).
- Banking malware (man-in-the-browser) alters what is sent versus what is shown, so authenticate transaction details (at least the new payee's account digits and amount) on an independent device.
- A password calculator that tells you whether a PIN is right lets a mugger verify a stolen PIN on the spot; return a wrong code for a wrong PIN instead.
- SMS as a second factor fails through SIM swap (often with phone-company insiders or hacked support staff), SS7 interception, and loss of channel independence when banking and authentication live on the same phone. App obfuscation (RASP) gives little assurance.
- Current note: phishing-resistant authenticators (passkeys built on FIDO2 and WebAuthn) bind login to the genuine site; for payments, still display and sign the payee and amount.
- Banks shift liability through terms and vague advice while training customers to answer security questions on unsolicited calls.
- Authorised push payment fraud and business email compromise trick payers into sending money: changed bank details from a hacked lawyer or supplier, fake bank-security calls. Instant irrevocable payments made large frauds easy. Mitigations: confirmation of payee, delays and friction for large first-time payments, contractually fixed bank details, and out-of-band verification of any change to payment details.
- Current note: the UK made reimbursement of authorised push payment fraud mandatory for most payment firms from October 2024, splitting the cost between sending and receiving firms; expect similar liability rules elsewhere.

## Non-bank payments and open banking

- PayPal, Western Union, hawala and e-money services are regulated differently; cash-out at any branch makes some favoured by criminals.
- Phone money such as M-Pesa succeeds through agent networks that convert cash; its security is simple (encrypted PIN over SMS or USSD) and its main problems are misdirected payments and integration. AliPay and WeChat Pay use QR codes and are national infrastructure with state data access.
- Sofort logged into customers' banks with their credentials; competition law upheld it and PSD2 now forces banks to let licensed third parties act for customers. This weakens traditional fraud and laundering controls, because the bank cannot refuse the third party's instructions.

## Related

- `../../Fundamentals/AccessControl/accessControl.md` — role-based access and separation-of-duty mechanisms.
- `../../Fundamentals/Protocols/protocols.md` — freshness, nonces and middleperson attacks behind the EMV failures.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — phishing, authorised push payment fraud and compliance budgets.
- `../../Fundamentals/Economics/economics.md` — liability, incentives and network effects in payments.
- `../MonitoringAndMetering/monitoringAndMetering.md` — prepayment tokens and metering built on banking-style controls.
- `../TamperResistance/tamperResistance.md` — HSMs, PIN pads and smartcards.
- `../AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — HSM API attacks, cloud HSMs and cryptocurrencies.
- `../Phones/phones.md` — SIM swap and SS7 attacks on second factors.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — audit, certification and why compliance is not assurance.
