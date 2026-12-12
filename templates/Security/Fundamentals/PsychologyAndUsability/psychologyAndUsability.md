---
name: security-psychology-and-usability
description: "Human factors in security: cognitive error types (slips, lapses, rule-based and knowledge mistakes), affordances, diversity in design, authority and conformity, the bystander effect, the social brain and deception, behavioural economics (prospect theory, present bias, defaults and nudges, affect heuristic, cognitive dissonance, risk thermostat), persuasion and scam principles, dark patterns, social engineering, phishing and its countermeasures, opsec and the compliance budget, deception detection, passwords end to end (choice, entry, memory, recovery, expiry, lockout and throttling, storage and hashing, cracking, remote checking, OAuth consent phishing, password managers, alternatives) and CAPTCHAs, based on Chapter 3 (Psychology and Usability) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing login, sign-up, account recovery, two-factor or passkey flows, password policies or storage, security warnings and confirmation dialogs, anti-phishing measures, payment confirmation, bot defences, staff security procedures, or when the user mentions phishing, social engineering, usable security, dark patterns, nudges, password rules, password expiry, lockout, SIM swap, or CAPTCHA."
---

# Psychology and Usability

Most real attacks target people, not machines. Deception is now the main way online security is defeated: to get passwords, leak confidential data, or push payments through. Online fraud is easier than its physical equivalent because digital protection signals are both harder for people to use and easier for crooks to forge than a bank branch or a face-to-face meeting. Design so that the safe way is also the easy way (as a potato peeler is easier for peeling and worse for stabbing than a knife). Use psychology to predict how users and staff will err and be manipulated, rather than blaming and retraining them after the fact. The same applies to programmers: many vulnerabilities come from security APIs and languages too hard to use correctly.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Make the safe path the easiest path**, with safe defaults and blocking of known-bad targets, rather than relying on user education that attackers keep outpacing.
- **Give dangerous actions a distinct interaction** clearly different from routine confirmations, and place the critical step before the reward so finishing the goal cannot skip it.
- **Make account recovery as strong as login**: no knowledge questions, a second factor beyond email, and notifications of new devices and security changes.
- **Let users choose long passwords**, reject common and breached ones, allow paste and password managers, and require changes only after compromise, never on a timer.
- **Store passwords salted under a slow, memory-hard one-way function**, never log failed credentials, compare secrets in constant time, and update retry counters before revealing the result where they cannot be rolled back.
- **Throttle guessing per account, per source, and across all accounts**, penalising common-password guesses, and avoid lockout rules that let anyone deny service to others.
- **Confirm payments and payee changes on an independent second channel** that shows the payee and amount, with delays and limits on first payments to new payees.
- **Design staff procedures that do not depend on resisting authority**: callback on directory numbers, few holders of powerful internal tools, strong authentication for them, and requests addressed to one named person.

### Red flags

- A destructive or high-risk action is confirmed with the same dialog and button as routine ones.
- Security depends on users parsing URLs, checking padlocks, or reading warnings correctly.
- Warnings are vague, frequent or mixed with marketing; security fixes are bundled with feature changes.
- Defaults favour sharing or the business, with granular settings offered as cover.
- Knowledge-based questions, or email alone, can recover a valuable account.
- SMS is the only second factor for high-value accounts, and recovery has a weaker path than login.
- Account lockout after a few failures with no thought for denial of service; or no rate limit across accounts and sources.
- Forced periodic password changes or composition rules with no breached-password check.
- Passwords stored with a fast hash, without salt, reversibly encrypted, or in logs.
- Secret comparison that returns early, or retry counters that can be rolled back or observed.
- Login forms that block password managers or paste.
- Shared, default or hard-coded service credentials, or credentials in scripts and repositories.
- Payments to new payees with no delay, limit or out-of-band confirmation of the payee and amount.
- Support or help-desk procedures that accept claimed authority without callback.
- Customer communications that contain links to log in, or ask for secrets by email or phone.
- OAuth integrations that let any third-party app request mailbox or file scopes without review.
- Dark patterns in sign-up, checkout or cancellation.
- CAPTCHAs with no accessible alternative.
- Data subject access requests answered on the strength of an email address.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Authentication factors per account value | Passkeys or app-based second factor for high-value accounts; SMS only as fallback | Tests cover each factor; review that no path is weaker than intended |
| Account recovery design | Recovery at least as strong as login; no knowledge questions; notifications on recovery and new devices | Abuse cases: attacker with personal facts, SIM swap, compromised email |
| Password policy | Minimum length, breached-password blocklist, no forced expiry, paste and managers allowed | Tests reject common and breached passwords and accept long passphrases |
| Password storage | Salted memory-hard hash (Argon2id or equivalent); never log credentials | Review of hashing parameters; tests that logs never contain passwords |
| Guessing defence | Throttling per account, per source and globally; weak-password-aware penalties; monitoring | Load test of distributed guessing; test that lockout cannot be used to deny service |
| Secret comparison and retry counters | Constant-time comparison; counter decremented before result; tamper-resistant storage | Timing test; review of counter ordering |
| Dangerous-action confirmation | Distinct interaction for risky actions; critical step before the reward | Usability walkthrough; tests that routine flows cannot trigger risky actions |
| Warnings | Specific consequence-based text; safe default prominent; blocking for known-bad | Review copy; test that known-bad targets are blocked |
| Payment and payee changes | Payee nomination, first-payment delay, transaction-detail confirmation on a second channel | Tests that new payees and changed details trigger the extra checks |
| Staff procedures | Callback rules, limited access to powerful internal tools, strong auth for admins | Audit of who can use account-takeover tools; tabletop of pretext scenarios |
| Bot defence | Rate limits and risk signals; accessible challenge only as a fallback | Accessibility review; tests that challenges have an alternative |
| Data subject access request verification | Verify through an existing authenticated channel | Test that an email address alone cannot obtain personal data |

## Cognitive psychology and human error

- Memory is reconstructive, not a recording; it drifts and can be manipulated. Repetition and context make things easier to remember.
- Do not misapply "seven plus or minus two." People find a menu by recalling where to look and then scanning; scanning ten items is only twice the work of five. Real limits are screen size (about ten items) and, for spoken menus, three or four. Check which memory faculty a rule of thumb actually concerns.
- Use human-computer interaction methods (task analysis, cognitive walkthrough, comparing users' mental models with the system's real logic).
- Classify errors by where they happen:
  - **Slips and lapses (skill level):** pressing the wrong key, or running a habitual action instead of the intended one (capture errors). Typosquatting harvests slips; habitual clicking of "OK" is exploited by malicious dialogs. Make dangerous actions (installing software, granting access, sending money) require a sequence clearly different from routine ones; requiring a password to install software makes people pause (from the 2nd edition). Errors also cluster after interruptions and perceptual confusion. Post-completion errors (forgetting the cleanup once the goal is met) explain why ATMs that return the card before the cash lose fewer cards: put the critical step before the reward.
  - **Mistakes (rule level):** people follow the strongest or most general rule rather than the right one. Phishers use HTTPS because "the padlock means safe," and put the bank's name at the start of a hostname on a different domain, because looking for a name is a stronger habit than parsing where it sits.
  - **Misconceptions (knowledge level):** people do not understand the system or pretend to. Studies showed students could not use PGP because public and private keys, encryption and signing confused them. Programmers likewise misuse access control and crypto APIs; insecure code still appears to work, and gets copied from colleagues and Q&A sites.
- **Affordances:** environments and interfaces invite certain actions. Software trains users' choices, and can be designed as a trap.
- Expect attackers to exploit predictable errors, perverse affordances, disruptions of the cues people rely on, and gaps between users' mental models and the system's logic. Run a cognitive walkthrough aimed at finding attack points, as you would a code review for vulnerabilities.
- Security is harder than safety because a sentient attacker deliberately provokes the errors.
- Some tasks the brain does far better than a computer (recognising faces and images, understanding speech in noise); use them to make the attacker's job harder than the user's (from the 2nd edition).

## Diversity and individual differences

- Products are designed by and tested on a narrow group, while over half the users may be women and many are old, young, disabled, less educated, non-native speakers or vulnerable. Male-default design has killed people in medicine and car safety; software is no different. Gender differences in computing are mostly cultural, not fixed.
- Risk perception varies by group, and bank anti-phishing advice proved easier for men to follow than for women.
- Do not rely on one token tester. Cover the whole stack (governance, research, design, development, testing) and include abuse survivors, the elderly and children; if the dev team is not diverse, compensate elsewhere.

## Social psychology

### Authority and its abuse

- Classic experiments showed most people conform to a group against their own eyes, obey authority against their conscience, and abuse power when given it.
- A phone hoaxer posing as a police officer got managers in dozens of US stores to strip-search employees; the employer was held liable for not training managers. Train staff to verify claimed authority, and design procedures that do not depend on an individual resisting it.

### The bystander effect

- When others are present, each person feels less responsible: a lone witness helps far more often than one among several. Address requests to one named person, not to a group. Security is usually seen as someone else's job.
- More recent CCTV studies show that in most public conflicts at least one bystander intervenes, and more interveners succeed more often. The effect is real but its name overstates it.

## The social brain and deception

- Human intelligence likely evolved for social purposes: to manipulate others and to detect manipulation. The brain is largely a machine for persuading; rhetoric comes before logic.
- **Theory of mind** (modelling others' beliefs) develops around age five, later on the autism spectrum. Many engineers are less skilled at deception, which partly explains why cybercrime grew once underground markets connected coders with criminals. Empathy deficits, dispositional or situational (scammers who think victims deserve it), drive many crimes.
- **Self-deception** helps people deceive convincingly; people avoid unwelcome information even when it is free, and prefer confirming sources (filter bubbles).
- **Intent:** people overreact to threats with a human enemy (terrorism) and underreact to larger impersonal ones (pandemics, climate).
- **Social reasoning:** people solve a logic puzzle far better when it is framed as policing a social rule (checking who is drinking under age). Frame security checks as social rules people already understand.
- **Minimisation:** the fraud triangle needs motive, opportunity and rationalisation. Undermining the rationalisation works: cheap search ads warning that DDoS-for-hire is illegal held the UK market flat while it grew elsewhere.
- **Online disinhibition:** anonymity, invisibility, asynchrony and missing status cues make people franker and nastier. Interaction design shapes online deception: closed groups reduce trolling but also critical thinking, which helps conspiracy theories and radicalisation spread.

## Heuristics, biases and behavioural economics

People have bounded rationality and decide with heuristics that are predictably exploitable.

- **Prospect theory:** losses hurt more than equal gains please. Phishing frames action as avoiding a loss ("your account is frozen").
- **Other heuristics:** anchoring on a first figure; judging likelihood by how easily examples come to mind (so vivid media coverage inflates terrorism fears); trusting what is seen over what is heard; overweighting unlikely catastrophes; believing conclusions we reached ourselves. People fear less what they control (driving) and fear more what is uncertain. They satisfice: choose good enough rather than calculate, partly because thinking has a cost.
- **Present bias and hyperbolic discounting:** immediate, certain costs (time to install an update) beat uncertain future benefits. Snooze-and-reminder options cut ignored updates sharply (from about 90% to about a third) and may double compliance; better still, make updates so painless they can be automatic. Present bias also explains much of the privacy paradox (saying privacy matters while trading data for free services).
- **Defaults and nudges:** most people keep defaults. Choice architecture (which choices, in what order, with what defaults) drives outcomes: opt-out pensions and organ donation, declaring honesty at the start of a form. Adversaries set defaults too: platforms default to open sharing and reset settings after redesigns. The control paradox: granular privacy controls give an illusion of control that makes people share more.
- **Default to intentionality:** when physical understanding runs out, people explain events by intent. Teaching users to parse URLs fails once they are confused; the emotional system takes over, and phishers win the instruction arms race. Prefer safe defaults over technical instruction.
- **Affect heuristic:** emotions are single-threaded and bad at probability. Making emotion salient (sex, politics, dread) makes people ignore odds. Cognitive overload and fatigue weaken self-control: a busy, cluttered site may sell more but also makes customers easier to phish.
- **Cognitive dissonance:** people persist in a wrong course rather than admit being fooled; hustlers exploit this. Teach staff to notice when newly set social cues push them to "just do" something they would normally question, and to stop and ask whether they are being worked. Such training is hard, and its budget is tiny next to the marketing budgets of firms that hustle customers.
- **Risk thermostat:** people adjust behaviour to hold perceived risk constant; seat belts led to faster driving that shifted casualties to pedestrians and cyclists. Evaluate interventions in realistic settings (ecological validity), not only in the lab.

## Deception in practice

### Persuasion, scams and dark patterns

- Selfish use of nudges ("sludge") is more common than benevolent use. Screens control menus of choice and use casino techniques (intermittent variable rewards) and bottomless feeds to drive compulsive use.
- Cialdini's six influence principles: reciprocity, commitment and consistency, social proof, liking, authority, scarcity.
- Stajano and Wilson's seven scam principles, distilled from hundreds of street scams: distraction, social compliance (deference to apparent authority such as "your bank" or "the police"), the herd (guard drops when everyone seems to share the risk), dishonesty (marks in on something shady will not complain), kindness (helpfulness exploited, from tailgating to sob-story password resets), need and greed, and time pressure.
- Fraud and aggressive marketing use the same techniques; rental scam detectors are hard to build because real agents behave similarly. Scammers add appeals to sympathy, credibility building and objection handling.
- Malware and potentially unwanted programs blur together; one distinguisher is distribution (many small botnets versus one big network). Bad firms are overrepresented among search ads and display cheap trust signals (privacy seals; fake landlords send ID copies genuine landlords never would). Treat cheap trust signals as a warning sign.
- A crawl of thousands of shopping sites found manipulative dark patterns (hidden subscriptions and costs, pressure selling, sneaking items into baskets, forced account creation) on a substantial share, many deceptive, concentrated on popular sites. Constant near-fraud erodes trust: people discount warnings that look like marketing, and say they are less willing to install updates that bundle features with security fixes. Keep security messages and security updates separate from marketing.

### Social engineering

- Targeting staff is as old as espionage. Pretext calling became industrial: a UK health authority trained staff to spot pretext calls and found about 30 a week, scaling to hundreds of thousands a year nationally. The lasting fix was that administrators stopped disclosing over the phone.
- Classic scams: steal a card, then phone the victim as "the bank" and ask for the PIN to cancel it. Authorised push payment fraud persuades customers to transfer money themselves, exploiting confusion about bank authentication. Customers can confuse banks too, for example by repeatedly "correcting" a name one letter at a time until it becomes another person's.
- Mitnick's attacks were mostly social: pose as a colleague, build familiarity with small requests, then ask for the password.
- A company chair hired investigators who obtained board members' and journalists' phone records by pretexting, and was forced out. A tax-agency audit got most staff called to give their user ID and set a known password, despite earlier audits. Phishing your own staff as an audit service has fallen out of favour: it distresses people without changing behaviour much.
- Social engineering also plants false public information: a fake press release about a CEO's resignation crashed a share price.

### Phishing

- Phishing replaced phone pretexting as the main method in this century, used by both criminals and spies against staff and customers. You cannot train customers reliably; they assume you are hustling them and take the easiest path. You also cannot design for the average: systems must be safe for non-native speakers, dyslexic users and people with learning difficulties, or you risk legal trouble. Make the easiest path the safest.
- An early experiment got about 40% of students to email their password in response to a fake "validation" request; few reported it.
- Bank phishing began crude and greedy, then reused genuine bank emails with altered links or provoked logins ("you added an email address"). Losses grew, then stabilised around 2015 thanks to two-factor or partial-password logins, better webmail spam filtering, and back-end fraud engines spotting cash-out patterns. Attackers rotate to whichever target is softest, then to non-financial targets (retail accounts, gift vouchers).
- Bulk phishing must recruit victims for cents; targeted attacks can spend months. The economic gap between the two is one reason cybercrime is not worse.
- Attacks lag research by years: automated context-personalised phishing, demonstrated in academic work, appeared in the wild a decade later targeting finance staff by name and title. Phish from a friend's apparent address or a supposed superior succeeds far more often than from a stranger (from the 2nd edition). Expect spear-phishing at scale.
- The 2020 Twitter compromise came from spear-phishing staff, over a thousand of whom could take over any account with internal tools. Limit who can use powerful internal tools, and require strong authentication and review for them.
- Current note: generative AI has made fluent, personalised phishing text and cloned voices cheap; do not rely on bad grammar or a familiar voice as signals.

### Operational security (opsec)

- Protect valuable secrets by limiting who knows them and by doctrine on what may be discussed with whom and how. Rules alone fail: train people, explain the reasons, and embed the rule socially so staff talk about the attacks they caught.
- Use callback: never discuss sensitive data on an inbound call; ring back on a number from your own directory.
- One tech firm stopped tailgating without turnstiles by creating a social rule: whoever holds a door is shown your badge, reinforced by the CEO at all-hands meetings. Senior and highly paid staff are often hardest to train.
- Common sense still applies: shred sensitive paper, clear desks. Train people you trust: embarrassing political emails blamed on hackers came from a consultant's household rubbish.
- **Compliance budget:** staff will spend only so much time on security tasks that do not help their goals. Measure it and spend it wisely. Better still, design systems so staff cannot disclose the protected data, or must involve colleagues to do so.

### Deception detection

- Polygraphs measure stress; their value lies in the interrogator's skill, and in the hands of the unskilled on low-stakes lies they are near random. Motion capture and gesture cameras did only slightly better. Treat claims of reliable automated lie detection as junk science.
- Statistical machine learning on behaviour works better and is less intrusive: card-fraud engines have done it since the 1990s, and a game-theoretic poker bot beat experts without reading any tells.

## Passwords

Passwords are close to the worst possible match for human memory: people cannot remember rarely used or frequently changed items, cannot forget on demand, recall worse than they recognise, and struggle with meaningless strings. Many passwords exist for the site's benefit (registration counts, marketing data, paywalls), and users rationally answer them with junk.

A full password system at a large provider includes registration and login with strength checks; recovery; protocol mechanisms for checking passwords locally or remotely; synchronisation across devices, including revoking a stolen device; intrusion detection that alerts on unusual use; and single sign-on. Large providers do intrusion detection, breach monitoring and new-device alerts far better than small sites, which is one reason outsourcing identity can make sense. Password reset desks are costly (one telco staffed hundreds).

### Password recovery

- Recovery is often the hardest and weakest part of authentication. Staff can be reset by someone who knows them; customers at scale need automated recovery.
- Knowledge questions are weak: answers are guessable or public (a candidate's email was taken via birth date and school), many users give false answers they then forget, and one large study found about a fifth of answers to a common question guessable in a few tries, many answers public, and about 40% of users unable to recall their own answers, while SMS reset worked twice as often. Abuse victims and celebrities may have no secret answers at all.
- Fraudsters opened online accounts for pensioners who had only dealt by post and redirected payments; mailing a paper notice of every account change stopped it.
- Email recovery makes the email account the master key for everything that depends on it. For important accounts, use a second factor.
- SMS codes stopped essentially all automated guessing, most bulk phishing and about three quarters of targeted attacks in one large study; an authenticator app raised those to nearly all bulk and about nine tenths of targeted attacks. But SMS fails to SIM swap (social-engineering the carrier into issuing a new SIM), SS7 signalling abuse, phone malware, and real-time phishing proxies that relay the code; hack-for-hire gangs defeated SMS two-factor this way.
- Notify users by email of logins from new devices and of security changes, so they can detect a compromise.
- A system is only as strong as its weakest fallback: an email loop with a provider you do not control, a phone number open to SIM swap, or a help-desk agent open to social engineering. Plan recovery for hardware-key users (a second key kept safe).
- Current note: passkeys (FIDO2/WebAuthn) bind credentials to the site's origin and resist phishing and real-time relay, unlike SMS and app codes; recovery remains the weak point, so harden it just as carefully.

### Password choice and entry

- Three concerns, in rising order of difficulty: will users enter it correctly, will they remember it without writing it down or choosing something guessable, and will they disclose it, by accident, on purpose, or through deception?
- New services create new guessing targets; weak passwords on cryptocurrency wallets were brute-forced for tens of millions, while forgotten wallet passwords have lost billions.
- Long, complex strings cause entry errors, which matter under urgency and cost support calls; composition rules are especially painful on phones. Prepayment meter codes of 20 digits proved usable even by people who could not read, once printed in grouped rows to cut entry errors. Nuclear firing codes were capped at 12 digits as the most that stressed operators could pass reliably over poor channels.

### Remembering passwords

- **Naive choice:** names, dictionary words, trivial variants. Requiring a non-letter turned "password" into "password1." Early studies cracked about a fifth to a quarter of real passwords with dictionaries and mangling rules; tools like Crack automated this. Large-scale analysis of tens of millions of leaked and live passwords now informs strength meters.
- **Training:** in a controlled trial, passwords built from initial letters of a memorable phrase were as hard to guess as random ones and as easy to remember as naive ones, but about a third of users did not follow instructions. Central assignment works in the army because it forces compliance, not because randomness is magic.
- For public services, let users choose, and reject clearly bad choices with a blocklist of the most common breached passwords (the UK agency suggested the top 100,000). For PINs, block the most popular values; a thief trying common PINs across a stolen wallet's cards succeeds about one time in eleven, and blocking the top choices improves that to about one in eighteen.
- Enforcement tracks market power, not value at risk: monopolies impose annoying rules; competitive sites rely on back-end detection.
- If you issue random passwords, people write them down; then treat the paper like the data it protects (a root password in an envelope taped to the server, a Wi-Fi key on the router).
- **Design errors:** "mother's maiden name" and similar facts are effectively public after decades of breaches. Contextual questions (the value of the last cheque) leak to suppliers and accountants and fail when the chequebook is away. Most people reuse a few passwords across many sites, so assume your users' banking password is also known to some dubious site.
- **Forced expiry** makes passwords weaker: users increment a suffix, and a large share of new passwords can be guessed from old ones. NIST reversed its advice in 2017: use long passphrases and change them only on compromise. Payment-card standards and auditors lagged.
- Users asked for random-word passphrases pick common word pairs with far less entropy than random selection; use dice-generated words from a large list (six words from a 7,776-word list give about 77 bits) when you need real strength.
- **Operational failures:** unchanged and unchangeable default passwords (the root of IoT botnets); passwords in plain sight on notes or welcome screens (the Prestel hack, using a maintenance password left on a development system, led to the UK's first computer misuse law); passwords demanded for no real reason; password stores that do not encrypt, and backdoors smuggled into password libraries.
- **Training customers to be unsafe:** banks send marketing with clickable links, use unfamiliar domains, get certificates wrong, phone customers and demand security details, and have even emailed customers asking for card number and PIN. Mail clients make every URL clickable. Even bank security teams have mistaken their own marketing for phishing. Keep internal context cues (separate phones or screens for sensitive work) and never ask customers to do what you tell them never to do.
- **Customer education fails as an arms race:** each rule ("check the English," "look for the padlock," "we include your last four digits," "hover over links") was promptly defeated, and the growing rule set confuses users, which helps attackers. Education is also used to dump liability on customers. Design for safe use instead of blame and train.
- **Warnings:** specific, concrete warnings about real consequences beat vague ones; simpler text and attractive, prominent safe defaults help (faces do not). Optimised warnings raised compliance only from about a third to about half. For known-bad sites, block at the browser or gateway rather than relying on users.

### Phishing countermeasures tried (from the 2nd edition)

- Per-site password hashing in the browser, bespoke banking software, client certificates, on-screen keyboards and coloured browser toolbars were all defeated or impractical: phishers asked users to install "upgrades" or return certificates, captured screen regions around clicks, or drew a fake toolbar inside the page. Centralised single sign-on concentrated risk; an early scheme let anyone impersonate anyone through a time-of-check-to-time-of-use flaw.
- One-time-password tokens fall to real-time relays unless they sign the transaction details. Password-authenticated key exchange stops an intermediary testing a weak password.
- Confirming the transaction itself over a second channel ("to send this amount to this payee, enter this code") gives strong assurance with good usability, provided the channels stay independent; SIM-swap fraud puts the phone company inside your security perimeter.
- Invest heavily in back-end controls. Early home banking allowed payments only to payees nominated in advance, with limits, and saw almost no fraud. Add a delay and extra authentication for first payments to new payees, and claw back stolen funds fast; criminals move to banks that are slow to recover money. Expect phishers to move to your suppliers.

### System issues

- "Online" (guesses limited) versus "offline" (unlimited guessing) no longer maps neatly onto architecture. Smartcards limit guesses offline through tamper resistance; protocols that send data encrypted under a password-derived key let an eavesdropper guess offline; and any guess-limited system becomes unlimited the moment its password hashes leak.
- Evaluate against the right threat: a targeted attack on one account; any account owned by one target; any account on one system (a fraudster wanting any account to launder money); any account on any system (spammers, or an attacker wanting any beachhead in a company); using one breached system to reach related ones; and denial of service against one user or all.
- **Lockout, throttling, monitoring:** locking accounts after a few failures invites denial of service (a phone company that cancelled calling cards showing more than one PIN let anyone cancel anyone's card, from the 1st edition). Most sites throttle instead; military systems may prefer protective monitoring with the option to drop rate limiting in a crisis. Penalise guesses of common passwords, protect users with weak passwords more aggressively, and do not punish clients that keep resubmitting the same wrong password (stale credentials). Password policy and intrusion detection interact; design them together (from the 1st edition).
- **Protecting users from each other:** in systems anyone can join, assume attackers are already legitimate users; one user's password must not unlock another's account. Partners can often guess passwords and recovery answers; give abuse victims a way to regain control.
- **Machine and service passwords:** server-to-server credentials rarely face quality checks, defaults persist (a well-known keystore default), dev teams share passwords that reach production, and credentials end up in scripts, file shares and log platforms. Use named keys backed by hardware security modules or attestation where you can afford it. Remember the pattern: phish one sysadmin, then chain your way through the network.

### Attacks on password entry

- **Interface design:** ATM keypads mounted vertically at head height expose PINs to onlookers; many users never shield their PIN, and banks then blamed customers for PINs captured by overhead cameras instead of fixing the terminals.
- **Eavesdropping:** rogue public Wi-Fi and network sniffers harvest passwords from unencrypted or intercepted sessions (from the 2nd edition).
- **Trusted path:** fake login screens on shared terminals are as old as time-sharing; a secure attention key (Ctrl-Alt-Del) once guaranteed a genuine prompt and was later dropped. ATM skimmers with cameras and doctored PIN pads capture card data and PINs; chip cards made cloning harder. If the terminal may be malicious, passwords alone are not enough.
- **Defeating retry counters:** comparing passwords one character at a time and returning early leaks timing, cutting a search from exponential to linear in length (an old operating system fell this way, and a car key receiver lit a fault lamp at the first wrong byte). Some smartcards revealed a wrong PIN by the current surge of writing the retry counter, letting attackers reset before the write. A phone's 10-try PIN limit was bypassed by imaging and restoring its flash memory. Compare secrets in constant time, update counters before revealing results, and keep counters where they cannot be rolled back.

### Attacks on password storage

- Bugs leak password files (a mainframe once displayed it as the message of the day); a building-access vendor left plaintext passwords and biometrics in an open database.
- Logs of failed logins contain passwords typed into the username field. Do not log failed credentials, and protect auth logs.
- **One-way encryption:** store a random per-user salt and the output of a slow, cryptographically strong one-way function of salt and password.
- **Cracking:** readable password files invite dictionary attacks with mangling rules; modern systems salt, iterate and restrict access, but recovery tools and root compromises still enable cracking. Cracked passwords fuel credential stuffing elsewhere.
- **Deception as defence:** honeypot systems or accounts that alarm on any login, and honeywords (decoy hashes for real accounts) that reveal a stolen password file when used.
- Current note: use a memory-hard password hash such as Argon2id (or scrypt or bcrypt where that is unavailable), per current OWASP guidance, and check new passwords against breached-password lists.

### Remote password checking

- Kerberos sends a key encrypted under the user's password, so an eavesdropper can test weak passwords offline. TLS protects passwords in transit but not if the server is compromised. Password-authenticated key exchange (SAE in WPA3) protects guessable passwords against such attacks.
- OAuth delegates authentication and access. It enables consent phishing: a malicious app with a plausible name asks the victim, on the genuine provider's page, to grant it access to their mailbox. Review third-party app consent screens, restrict which apps can request sensitive scopes, and monitor grants.

### Absolute limits

- With centrally assigned random passwords, the chance of guessing within a password's lifetime is roughly lifetime times guess rate divided by password-space size.
- Ask whether the attacker wants one particular account or any account. With per-account limits only, an attacker tries one or two guesses on every account; you need rate limits across all accounts and per source, plus analysis of failed-login patterns. Then decide in advance what you will do when you detect an attack, since shutting down is itself a denial of service.
- A templated password scheme that looked large shrank to about 2^29 when made case-insensitive, guessable in about two months at 100 guesses per second spread across many accounts. On a large consumer site, poor choices mean 100 guesses a second may yield an account a second.

### Password managers

- Letting the browser or a manager generate and fill random passwords is pragmatic: it fills only on the matching site, which also resists phishing. Risks: forgetting the master password, and a single compromise exposing everything; browser master passwords are often off by default.
- Third-party managers add generation, reuse detection, breach tracking and backup, but some products have been badly insecure (plaintext storage, autofill and subdomain flaws). Assess before recommending.
- Do not block password managers (for example with autocomplete off on login forms): users then choose weaker passwords and lose the phishing protection; one bank had to reverse such a change within a day.
- Plan backup and recovery: dead laptop, dead phone, hijacked phone number, death or illness, and how an executor finds the master secrets.

### Will passwords go away?

- App-only services let the phone's lock protect the account, but recovery via email or SMS means account takeover becomes phone takeover (SIM swap, Android malware, signalling attacks, theft) or email compromise. Things change less than they seem.
- A systematic comparison of alternatives found that the schemes with net benefit were mostly variants of single sign-on (with a privacy cost), and that every security gain gives up some of passwords' ease, efficiency and low cost. Hardware tokens such as bank-card readers rated highly; firms targeted by states issue hardware tokens to all staff.
- Biometrics on phones and national ID cards are spreading, but tokens and biometrics still sit beside passwords, as a backstop and in recovery. Devices with no interface use trust on first use.
- Authenticate data subject access requests properly. A researcher sent requests to 150 firms posing as his fiancée; a quarter accepted only an email address or phone number, others took easily forged ID, and he obtained her card number, social security number and breach history. Define the procedure before requests arrive, including for people who were never customers.

## CAPTCHAs

- CAPTCHAs use a task humans find easy and machines hard, first to stop scripted mass sign-ups and password guessing across many accounts.
- Distorted-text CAPTCHAs fell to implementation flaws, better image processing, commercial solvers, and relay attacks (getting people to solve them as the price of something they want). By 2011 the market used human solvers in low-wage countries at about half a dollar per thousand.
- Later systems have users do useful labelling, cross-check answers, and slow responses to tens of seconds to raise the cost of cheap labour.
- CAPTCHAs are often thoughtless: inaccessible to visually impaired users and impossible for people who do not read the site's language. Provide accessible alternatives.
- Current note: machine learning now solves most visual CAPTCHAs; providers have moved toward invisible risk scoring and proof-of-work style challenges. Treat a CAPTCHA as one friction signal within rate limiting and abuse detection, never as proof of humanity.

## Related

- `../../Fundamentals/WhatIsSecurityEngineering/whatIsSecurityEngineering.md` — the whole system includes its users; incentives and security theatre.
- `../../Fundamentals/Opponents/opponents.md` — who phishes and social-engineers, and at what scale.
- `../../Fundamentals/Protocols/protocols.md` — challenge-response, man-in-the-middle and relay attacks behind second factors and password protocols.
- `../../Fundamentals/Cryptography/cryptography.md` — hash functions, key derivation and timing channels.
- `../../Fundamentals/Economics/economics.md` — the privacy paradox, liability dumping and incentives behind password rules.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — SIM swap, authorised push payment fraud and back-end payment controls.
- `../../InDepth/Biometrics/biometrics.md` — biometrics as an authentication alternative.
- `../../InDepth/SideChannels/sideChannels.md` — timing and power leaks in password and PIN checks.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — browser defences, certificate warnings and phishing at network scale.
