---
name: security-opponents
description: "Threat actors and how they operate: state intelligence and cyber-operations (Five Eyes bulk collection, Chinese, Russian, Middle Eastern, Iranian and North Korean capabilities, supply-chain tampering, attack scaling, attribution), the cybercrime economy (botnets, malware developers, spam, credential stuffing, hack-for-hire, cashout, ransomware, payment fraud, business email compromise, insiders, corporate attacks, whistleblowers), security researchers and disclosure, and personal abuse (hate mobs, online shaming, bullying, intimate partner abuse, stalkerware), based on Chapter 2 (Who Is the Opponent?) of Ross Anderson's Security Engineering (3rd edition, 2020). Use when writing or reviewing a threat model, choosing which attackers a design must resist, designing account recovery, logging, incident response, payment approval or whistleblowing channels, assessing supply-chain or vendor risk, or when the user mentions threat actors, APTs, nation states, ransomware, botnets, credential stuffing, insiders, stalkerware, abusability, or responsible disclosure."
---

# Who Is the Opponent?

Know your enemies before you design defences. A cryptographic primitive can be built to resist every reasonable adversary, but a whole real-world system cannot resist all threats and still do useful work at sensible cost, so you must decide whom you defend against. Classify opponents by motive (spies acting for states, crooks acting for money, researchers acting from curiosity, fame or conscience, and abusers acting for personal reasons), estimate their capabilities and how sure you are, and ask how that picture will change over the system's lifetime. Large platforms face all four classes; most firms and people face only some. Tools built by spies eventually reach crooks, so a capability you ignore today may be in criminal hands tomorrow.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Name the opponents for each asset by motive and capability** (spies, crooks, researchers, abusers, insiders, competitors), and record which ones you choose not to resist.
- **Judge an attack by how its cost scales across targets**, not by the cost of one instance, since bulk attacks make each extra victim almost free.
- **Assume tools used by states today will be used by criminals tomorrow**, and size long-lived defences for that.
- **Treat administrators, vendor support, and lawful-access interfaces as attack paths**, guarding them with strong authentication, logging, and review.
- **Encrypt every hop you control**, including links between data centres and from the content delivery network back to your servers, rather than trusting what is internal.
- **Protect update channels, build systems, and dependencies as production assets**, keeping one patchable copy of each library and verifying what you ship.
- **Design person-to-person features for abusability**, assuming a household member who knows the victim's passwords and recovery answers and holds the device.
- **Keep logs good enough to tell commodity infections from targeted attackers**, and have offline tested backups, payment verification, and an incident response plan ready.

### Red flags

- The threat model names "hackers" with no motive, capability or scale, or assumes one attacker type for every asset.
- Internal service-to-service, data-centre-to-data-centre, or CDN-to-origin traffic is unencrypted because "it's inside."
- A lawful-intercept, support-impersonation or admin backdoor exists without strong authentication, logging and review.
- Administrators or vendor support accounts use password-only remote access.
- Devices ship with shared default credentials, or credentials users cannot change.
- Update, plugin or advertising channels deliver code without signature verification.
- Account recovery relies on knowledge questions or SMS alone, with no rate limiting or credential-stuffing defence.
- A payment or bank-detail change can be made by email instruction without out-of-band verification.
- Backups are online, writable from production, or never tested for restore.
- Sensitive dossiers (clearance files, health, abuse reports) are centralised with no strong case for it.
- Code paths detect test or audit conditions and change behaviour.
- A reporting, whistleblowing or survivor-support page loads third-party trackers or scripts.
- Features such as location sharing, shared family accounts or remote device management are designed with no thought for an abusive member of the household.
- Vendored or copied dependencies (many versions of the same library) that nobody can patch.
- Legal threats are the planned response to a researcher's vulnerability report.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Which opponent classes (state, criminal, researcher, abuser, insider, competitor) are in scope for each asset | Controls sized to those opponents; out-of-scope threats documented | Review checks every asset has named opponents and a rationale |
| Encryption on internal and backhaul links | TLS or equivalent on every hop, including between data centres and CDN to origin | Tests or config checks fail on any plaintext internal link |
| Admin and vendor access model | Strong authentication for privileged and remote-maintenance access; just-in-time access; audit logs | Review confirms no password-only privileged access and logs are retained |
| Account recovery and login abuse | Breached-password checks, rate limits, credential-stuffing detection, recovery that does not rest on guessable facts | Tests for rate limits and recovery paths, including an attacker who knows personal facts |
| Payment and bank-detail change procedure | Out-of-band confirmation and dual approval for new payees or changed details | Tests show an email instruction alone cannot redirect a payment |
| Ransomware resilience | Offline or immutable backups, segmentation, restore runbook | Scheduled restore test; review of backup isolation |
| Update and supply-chain integrity | Signed updates and dependencies; single maintained copy of each library; inventory | Build fails on unsigned artifacts or unpinned or duplicated vulnerable dependencies |
| Logging for attribution and response | Logs sufficient to tell commodity from targeted attacks; incident response plan | Tabletop exercise; review of log coverage and retention |
| Abusability of person-to-person features | Safety features for survivors: activity alerts, no deletion traces, safe evidence export | Abuse-case scenarios written and tested alongside use cases |
| Vulnerability disclosure | Published disclosure policy and security contact; triage process | Review confirms the channel works and response times are met |

## How the threat landscape got here

- Early computing had few real enemies: students gaming shared machines, pranksters guessing dial-up passwords. Malware was a curiosity until PC viruses and the 1988 Internet worm.
- Mass adoption brought spam (mid-1990s), distributed denial of service (late 1990s), and card fraud in the dotcom boom. At first one person did the whole crime.
- Underground markets from about 2003 to 2005 let criminals specialise (malware writing, credential harvesting, cashout), get good at each step, scale and globalise, much as manufacturing did in the industrial revolution.
- Governments set out to collect and index network data at scale. Social networks put everyone online, including harassers, bullies and extremists.
- The landscape has since stabilised and is well documented. Online crime is now about half of all crime by volume and by value in developed countries.

## Spies: state actors

Governments combine passive bulk surveillance with active intrusion, supported by hundreds of vendors selling interception and exploitation tools. They differ in scale, objectives and capability.

### The Five Eyes (USA, UK, Canada, Australia, New Zealand)

- **Lawful access channels get repurposed.** Prism was an interface built for warranted FBI wiretaps of major mail and social platforms; analysts used it for foreign intelligence at scale by asserting the target was a non-US person. Assume any lawful-intercept or support-access interface in your product is a high-value target for misuse and for other states.
- **Bulk call records.** A secret court order compelled a carrier to hand over all call detail records; officials had denied such domestic collection.
- **Cable tapping (Tempora, following the satellite-era Echelon).** Transatlantic fibres were tapped, massive volume reduction applied, traffic selected by phone numbers, IP addresses and other selectors, and buffered for about 30 days. Geography matters: whoever controls the landing points of cables controls the tap.
- **Inside the cloud (Muscular).** Traffic was collected between providers' data centres, where it travelled unencrypted even though the user-facing link used TLS. Providers then encrypted internal links. Similarly, content delivery networks often terminate TLS at their edge and send traffic unencrypted over the backhaul unless the customer pays for more. Encrypt every hop you control, including internal and backhaul links.
- **Special collection.** Embassy antennas harvest cellular traffic; agents implant equipment in foreign telcos and exchanges, plant bugs, recruit insiders, and collect electromagnetic emanations from screens. A cartel leader was caught after his system administrator was suborned. Your administrators are an attack path.
- **Supply-chain interdiction.** Exported routers were intercepted, implanted and resealed. A state secretly owned a leading supplier of cipher machines for decades.
- **Subverting standards (Bullrun, Edgehill).** A well-funded programme steered research, placed people on standards committees and pushed weak standards; the Dual_EC_DRBG random number generator contained a backdoor. Export controls on key length did the most lasting damage, leaving weak crypto in door locks, car locks and VPNs. Supply-chain attacks on widely used software are played by many states and private actors.
- Current note: since the book, supply-chain compromise has become a mainstream attack path (the SolarWinds Orion build compromise disclosed in 2020; the backdoor planted in the XZ Utils compression library, found in 2024). Keep a software bill of materials, pin and verify dependencies, and protect build systems as production assets.
- **Searching it all (XKeyscore).** A federated query system across hundreds of collection sites let analysts search email, chats, address books and browsing; keep metadata about 30 days and content a few days; get alerts when a target acts; and add plugins for new formats. It also found "all exploitable machines in a country" from a crawler that fingerprints software versions. The SIM-card maker Gemalto was hacked by identifying its administrators, phishing them, and stealing card keys in bulk.
- **Breaking VPNs (Longhaul).** Many VPN and TLS deployments shared a few 1024-bit Diffie-Hellman primes, making a one-off large computation pay for decrypting much traffic (the Logjam line of reasoning). Avoid small shared groups and legacy key sizes.
- **Exploiting endpoints (Quantum).** Rather than break TLS, inject packets that redirect a target's browser to an exploit server; other variants attack software updates and in-app advertising code. If an attacker can race your traffic, unauthenticated update and ad channels are entry points.
- **Hacking infrastructure (CNE).** In Operation Socialist, GCHQ identified key engineers at Belgacom, compromised their PCs via injected web traffic, then used their admin rights to implant authentication servers, billing servers and core routers, gaining roaming traffic and access to EU institutions. Compromising one key technician is generally the entry ticket to a network; vendor remote-maintenance accounts with only a password make this easy.
- **Tool leaks.** NSA exploits leaked by the Shadow Brokers were reused in NotPetya and WannaCry. The CIA's Vault 7 tools covered remote access trojans, air-gap jumping via USB drives, router compromise, document watermarking to trace leakers, firmware implants and anti-forensics. Police in France compromised the EncroChat encrypted phone network. Assume nation-state tooling becomes commodity tooling.
- **The analyst's workflow.** Map contact networks from traffic data, flag co-travelling phones, mine messages adaptively by switching between reading individual items and bulk statistics, then move from hunting to gathering: account contents, browsing, and implants that turn a phone into a microphone, camera and locator. End-to-end encryption is bypassed by taking the endpoint. Analysts work through proxies on botnet machines.
- **Offensive operations.** Stuxnet used four zero-days and two stolen code-signing certificates to reach air-gapped centrifuge controllers and fed operators false readings while causing damage. It triggered a global rush for cyber weapons and raised zero-day prices. Signing keys and operator displays are part of your attack surface.
- **Attack scaling.** Tapping one phone by following the target is skilled, risky and low yield; tapping everyone from an embassy roof, or hacking the telco, costs more up front but makes each extra target almost free. Likewise an index of which software runs on which Internet host lets one exploit hit many targets. Evaluate attacks by how their cost scales, not by the cost of a single instance.

### China

- Demands unrestricted access to data inside its borders: a dissident was trapped through a US webmail provider's data; a localised Skype build scanned messages for keywords and uploaded matches. Operation Aurora hacked Google to learn which Chinese agents US authorities were watching, by reaching the lawful-intercept system.
- Sees Western platforms and anonymity tools as part of an ongoing contest with the West, so commercial firms are fair targets alongside defence contractors.
- Early attacks used smart people with crude tools and poor operational security: the spear-phished office of the Tibetan government in exile (a booby-trapped PDF from a seemingly local colleague, then a compromised mail server that infected every attachment), and a related network of about 1,300 compromised machines in over 100 countries. Lesson: an email from the person ten feet away is not proof of anything.
- Later work grew sophisticated: the OPM breach of clearance files on about 22 million people (a "database of ruin" that should never have been centralised), the F-35 design theft, zero-day campaigns against the Uighur diaspora's iPhones via compromised websites, compromised software updates from a PC maker and popular games, and years-long theft of call records from Western carriers.
- The Huawei evaluation found no backdoor but very poor engineering: dozens of full and partial copies of many OpenSSL versions, some unsupported and vulnerable. Code you cannot patch is code anybody can exploit. The only router vendor actually caught with a malicious backdoor was Juniper, which shipped the Dual_EC backdoor in a way others could exploit.
- Strategic concern is less mass wiretapping than the ability to disrupt networks (for example, BGP routing) during tension. Posture is mostly defensive with diligent intelligence gathering and growing disinformation capability.

### Russia

- A major centre of cybercrime, with an open, Western-connected domestic Internet, aggressive regional ambitions, and a strategy of undermining Western institutions.
- Estonia (2007) suffered DDoS on government, banks and media after a statue dispute, which led to the Tallinn Manual on the law of cyber conflict. Georgia (2008) saw targets posted for volunteer attackers.
- In Ukraine: a hacked election commission website showing a false winner, and the first cyber attack to cut mains electricity (about 30 substations, 230,000 people), using implants placed months earlier.
- NotPetya (2017), the most damaging cyber attack to date, spread through the update service of a widely used accounting package, then laterally via the leaked EternalBlue exploit and harvested Windows credentials. It posed as ransomware but could not decrypt. Large multinationals lost hundreds of millions each, and one insurer refused to pay, citing an act-of-war exclusion. Lessons: software update channels are supply-chain weapons; flat Windows networks let one foothold take everything; your insurance may not cover state attacks.
- Election interference combined hack-and-leak of campaign email with troll-farm disinformation on social media. Defences that help: cross-party agreements on campaign conduct and media literacy.

### Other states and the cyber-arms trade

- Some states have switched off the Internet during unrest. Gulf states combine spyware, troll farms and physical coercion; one ran a team of foreign mercenaries using iPhone zero-click exploits and social engineering against foreigners. A head of state's phone was reportedly compromised through a messaging app; platform insiders were charged with passing account data on critics.
- Syria scaled collection through brutality: extracting a detainee's passwords under threat, then spear-phishing all his contacts.
- A cyber-arms industry, mostly in the USA, Europe and Israel, sells phone malware, in-country mass surveillance and phone-signalling tracking to repressive states, who use them against people living in democracies. Selling cyber weapons is worse than selling guns because they reach your own residents.
- Iran built capability from local hacker forums, focused on dissidents; it compromised the DigiNotar certificate authority to read dissidents' Gmail and wiped thousands of machines at Saudi Aramco.
- North Korea destroyed much of Sony Pictures' infrastructure and leaked its email, released WannaCry (stopped by a kill switch, after disrupting carmakers, a chip foundry and UK hospital emergency departments), stole $81m from Bangladesh's central bank through the interbank messaging system, and stole over $1bn from cryptocurrency exchanges.

### Attribution

- Attribution online is easier than often claimed: people make operational-security mistakes, and threat-intelligence firms can often attribute even false-flag operations with reasonable confidence.
- Some cases remain open. The leaked climate-science emails may have been an internal leak or an accident; the real damage came from how they were spun.
- The Equifax breach exploited an unpatched web framework (or, per later litigation, a default admin password), found a plaintext password file to dozens of databases, and ran for 76 days. The stolen data was never used criminally, which pointed to a state actor; Chinese military officers were later indicted. Patch promptly, never keep plaintext credentials, and do not assume the absence of fraud means absence of compromise.
- Intelligence and crime are entangled and becoming more so.

## Crooks: the cybercrime economy

Cybercrime is about half of all crime, yet law enforcement typically spends under one percent of its budget on it; for years it went uncounted, so crime appeared to fall. Computer fraud is old (an insurer fabricated tens of thousands of policies in the 1960s and 1970s and built a system to manage them), but industrialised cybercrime dates from the underground markets of the mid-2000s. A few thousand specialists earning tens to low hundreds of millions impose costs of billions; total costs to society often run two orders of magnitude above what criminals actually take. Most criminal "jobs" are now dull support and sysadmin work.

### Criminal infrastructure

- **Botnet herders.** Botnets went from SYN floods and spam (one botnet sent tens of millions of spam a minute from over a million machines) to peer-to-peer control to resist takedown, then domain generation algorithms (generating hundreds, then tens of thousands, of rendezvous domains a day). Defenders answered by joining peer-to-peer networks, registering or blocking generated domains with registrars, and sinkholing control servers to collect lists of infected machines. Randomisation cuts both ways: defenders can sit on generated names too.
- The universal fix is cleaning infected machines, but owners whose machine still works have little reason to act. Some ISPs quarantined infected customers, which gets harder as homes fill with devices that have no user interface. Modern botnets are multilayer (peer-to-peer footsoldiers, a few control nodes found by generated domains), split into small botnets that defenders ignore, and earn money mostly from click fraud.
- **IoT botnets (Mirai).** Cameras with a fixed, unchangeable default password were infected within minutes of going online; one attack on a DNS provider took major sites offline for hours, and over a thousand variants followed. Never ship devices with shared default or unchangeable credentials.
- **Malware developers.** Specialists turn vulnerabilities into exploits (hard against stack canaries and address randomisation), write remote access trojans, resilient command-and-control, and banking payloads; the most valuable are maintained platforms updated against antivirus. Each niche has a handful of operators, so arrests make a temporary difference; many live where they cannot be extradited. On Android, unpatched phones get rooted, but often the threat is simply apps that do harm, such as stealing SMS authentication codes.
- **Spam senders.** Spam cost ISPs and tech firms about $1bn a year in countermeasures while earning spammers perhaps one percent of that. Large webmail providers filter best because of scale. Getting past filters is now a specialist service others rent.
- **Bulk account compromise.** Botnets guess passwords and recovery answers constantly; large mail providers recover tens of thousands of accounts a day. Credential stuffing (replaying passwords breached at one site against all others) was still the largest source of attempted account compromise in 2019. A primary email account unlocks recovery for bank and other accounts and enables scams such as the stranded traveller. Current note: phishing-resistant passkeys (FIDO2/WebAuthn) remove the reusable password that credential stuffing depends on. Pay-per-install services implant malware to order, priced per thousand machines by region.
- **Targeted attackers.** Hack-for-hire services compromise a named account for a fee (about $750), by research, repeated spear-phishing, recovery procedures and related accounts. One firm in India targeted critics of an oil company and net-neutrality advocates. The same methods are used at scale against small-business owners and finance staff.
- **Cashout gangs.** Prices on underground markets show where value lies: a card number with expiry sells for under a dollar; adding CVV, name and address raises it. Laundering routes shift every few years (mules buying goods, mules recruited as "agents," banks abroad, unlicensed digital currencies, then cryptocurrency until exchanges were made to identify customers). One operator admitted over half a billion dollars in losses.
- **Ransomware.** Low-end ransomware aimed at consumers often encrypts nothing (scareware) and mostly demanded gift cards or wire transfers. Ransomware-as-a-service operators are often amateurs who cannot decrypt even if paid. Professional gangs penetrate a network, wait until backups have rotated through encrypted data, then demand large sums, increasingly with threats to leak data. Local governments and hospitals were heavily hit.

### Attacks on banking and payment systems

- Card fraud moved from lost and stolen cards to forgery in the 1980s to online card-not-present fraud; it spawned the underground markets. Over a decade card fraud doubled in absolute terms while falling slightly as a share of value: the system grows more efficient.
- So-called identity theft is old-fashioned impersonation; calling it theft of the customer's identity shifts liability from the bank that was deceived to the person impersonated. Watch for that framing in your own terms of service.
- Retailer breaches harvest card numbers and cost retailers dearly in notification and card reissue.
- Online banking: phishing from 2005; banks added two-factor authentication or asked for a few password characters; criminals switched to banking trojans that wait for the user to log in, then make payments to mule accounts and hide them from the user (man-in-the-browser), sometimes with a human operator live.
- Business email compromise: a crook takes over or imitates a supplier and announces new bank details, or impersonates the CEO to order an urgent payment; phone fraudsters posing as the bank talk customers into releasing authorisation codes. Ordinary payment controls stop most of this; victims are badly run large firms and mid-sized firms with money but weak controls.

### Sectoral ecosystems, insiders and corporate attackers

- Sectors develop their own crime scenes. Travel fraud sells cheap tickets bought with stolen cards, obtained by hacking agents or airlines, issued by corrupt staff, or paid with stolen air miles; some passengers are complicit and some are dupes, and tickets are issued at the last minute so alarms come too late.
- Insiders cheat employers, partners cheat each other, firms cheat shareholders. Double-entry bookkeeping is the main defence, and auditors' demands drive accounting software controls.
- Firms attack each other and their customers. Printer, console and even fridge-filter makers use cryptography to lock out third-party consumables, and rivals break it; US courts allowed the cloning of a printer vendor's chips. Such contests can bring PhD teams, millions in funding, and electron microscopes.
- Covert corporate cheating: Volkswagen's diesel software detected emission tests and ran clean only under test, leading to executive prosecutions and tens of billions in penalties; other carmakers were fined too. Lesson for engineers: code that detects evaluation conditions to behave differently is fraud.
- Some products exist to defeat a protection class: thin overlay SIMs that sit on top of the real SIM and act as a man in the middle, built to dodge roaming charges, also enable bank fraud.
- When building a threat model, ask which capable, motivated opponents exist among your competitors and among competitors of your suppliers.

### Whistleblowers

- A bank CEO was fined and lost part of his bonus for trying to unmask a whistleblower. Look at leaks from the whistleblower's side: most report ordinary wrongdoing such as bribery or harassment, and many lose their jobs while the problem continues.
- Robust channels to report wrongdoing matter more than technical leak prevention. Route reports to the board's audit committee, not just to HR, and include a way to raise concerns about management decisions, not only crimes by staff.
- A large firm's whistleblowing hotline page carried trackers from social networks and third-party scripts, so those companies could identify unhappy staff. Never put third-party tracking on a reporting or support page for sensitive matters.
- Usually the whistleblower is identifiable anyway; what decides the outcome is external support and culture. Anonymity sometimes matters: the UK parliamentary expenses leak forced full publication and led to resignations and prosecutions.

## Geeks: security researchers

- Academics, company researchers, hobbyists and hacktivists find vulnerabilities for curiosity, reputation, customers, challenge, frustration (circumventing locks on things they own) or altruism. Researchers reproduced attacks on chip-and-PIN cards that criminals had found first and helped victims whose banks had refused refunds.
- Disclosure evolved from legal threats against researchers, to anonymous full disclosure that helped attackers, to coordinated (responsible) disclosure with a notice period before publication. Bug bounties now pay some researchers over a million dollars in total.
- Since Stuxnet, states stockpile vulnerabilities, and brokers buy them to sell to cyber-arms suppliers; used exploits eventually spread, get reverse-engineered and patched.
- Traditional industries lag. Volkswagen sued university researchers who analysed its remote key entry system, and lost, publicising the weakness. Firms that hide problems harming customers should expect an insider or researcher to expose them.

## The swamp: abuse against people

Abuse targets people rather than property, from schoolyard bullying to state campaigns that flood legislators with threats. Some forms scale; some do not.

### Hacktivism and hate campaigns

- Activism moved online from organising letter campaigns to triggering uprisings; governments cracked down and activism spread into hate campaigns and radicalisation, often covertly funded by governments or parties, sometimes by single-issue groups.
- The spectrum runs from lawful NGOs, through groups gaming media analytics with bots, partisans harassing from pseudonymous accounts, hackers defacing sites and doxxing, up to people jailed for terrorism. An animal-rights campaign against a university began with mass distressing emails (easily handled by closing the senders' accounts) and escalated to physical intimidation that achieved its aim.
- Online shaming forms spontaneous mobs around a viral incident. Gamergate showed coordinated, leaderless harassment (doxxing, swatting, driving people from their homes) organised on anonymous boards. Politicians at every level now stir up mobs; in some countries this leads to lynchings.
- Platforms struggle to tell jokes, abuse, conspiracy theories and state information operations apart automatically, so they hire ever more moderators.

### Child sex abuse material

- Regulation of such material came first, internationally, in 2001, but laws often chase outrage rather than reduce harm. The case shows how not to regulate online harms: forensic failures, slow takedown, weaponisation, and a gap between law and social norms.
- A UK operation arrested thousands of men whose card numbers appeared on an abuse site; perhaps half were card-fraud victims. Payment data proves the card was used, not who used it.
- Takedown is slow because it is reserved for public bodies; the private contractors banks use against phishing sites work much faster. Strict-liability possession offences let attackers plant material and report the target.
- Teen sexting became normal after smartphones, so laws written assuming any image of an under-18 is abuse now criminalise teens and enable blackmail and setups.

### School and workplace bullying

- Bullying is mostly offline: in one UK survey, cyber-bullying was a minority of constant bullying. In a French national survey, under a fifth of reported threats were by social network or phone.
- Research finds the effect of social media on adolescent well-being small and dependent on method, and teen suicide rates have not risen. Base design responses on data, not media panics.

### Intimate relationship abuse

- Abuse by current or former partners is common (suffered by about a quarter of women and a tenth of men) and is the insider threat to individuals. Ex-partners account for most stalking.
- Non-consensual intimate imagery is now taken down by large platforms on the victim's request.
- Standard security advice fails here: the abuser knows the victim's passwords and can answer every recovery question. Expect three phases: physical control (the abuser has the device and may install malware or destroy it), a high-risk escape (on average seven attempts; cutting off online access can make other abuse escalate), and life apart (hiding location, contact details and children's posts, possibly for life).
- Design for survivors: usability under stress; multiple accounts; histories that do not reveal deletions; two-factor authentication; notifications of unusual activity; private browsing; and ways to capture evidence for court with minimal trauma.
- Stalkerware is marketed to abusive partners, often breaks the law, and has poor security; over half of abusers in some studies used it.
- Households are not units, devices are not personal, and the buyer is not the only user. Abuse is entangled with ordinary care between partners, parents and children, and adult children and elderly parents; participants often disagree about which parts are abusive. Watch for co-presence (shared physical access) and power imbalance.

## What to do as a defender

- Work out who might attack you and how, and keep enough evidence to find out afterwards who did and how.
- Consider how your system could be used to attack others; failing to foresee this brings legal and political trouble.
- Think about abusability, not only usability: how could crimes against your system, or abuse through it, scale?
- Spear-phishing is the standard tool for targeted attacks by crooks and spies alike; both use botnets as infrastructure; crooks mostly harvest opportunistically at scale; the mob is the weapon of the swamp.
- Patching and antivirus are not enough. Monitor the network and keep logs good enough to tell a commodity botnet infection from a targeted attacker who will fight to regain a lost foothold.
- Prepare incident response: know whom to call for forensics and who speaks to the press.
- Put essential controls in place: offline, tested backups against ransomware; payment verification procedures against business email compromise; and fitting equivalents for your other threats. Large firms should have these; help small ones get enough of them.

## Related

- `../../Fundamentals/WhatIsSecurityEngineering/whatIsSecurityEngineering.md` — the policy, mechanism, assurance and incentive framework the threat model feeds.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — phishing, social engineering and passwords, the main tools of these opponents.
- `../../Fundamentals/Protocols/protocols.md` — replay, relay and man-in-the-middle attacks used by state and criminal actors.
- `../../Fundamentals/Economics/economics.md` — why defenders underinvest and how criminal markets work.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — payment fraud and insider controls in detail.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — botnets, malware and network defence.
- `../../InDepth/ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — cyber conflict, the law of war, and disinformation.
- `../../InDepth/Phones/phones.md` — IMSI catchers, SIM swaps and phone-network attacks.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — the policy history of surveillance and the crypto wars.
- `../../InDepth/CopyrightAndDRM/copyrightAndDRM.md` — accessory control and corporate conflict over consumables.
