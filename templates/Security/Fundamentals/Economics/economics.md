---
name: security-economics
description: "Security economics: externalities, monopoly and lock-in in information markets, asymmetric information and lemons markets, public goods, game theory (prisoners' dilemma, repeated and evolutionary games), auction theory and ad markets, why platforms ship insecure, the patching cycle and coordinated disclosure, weakest-link versus sum-of-efforts defence, DRM and tying, competition policy, perversely motivated guards, the privacy paradox, organisational behaviour and the economics of cybercrime, based on Chapter 8 (Economics) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when a security failure looks irrational, when deciding who bears the cost of a failure or a control, designing liability, fraud-dispute or refund rules, a vulnerability disclosure or bug-bounty policy, patch and support lifetimes, lock-in, data portability or anti-interoperability features, reputation systems, ad or auction mechanics, or privacy defaults, or when the user mentions incentives, externalities, moral hazard, adverse selection, market for lemons, network effects, switching costs, bug bounty, zero-day market, cyber-insurance or the privacy paradox."
---

# Economics

Many security failures are not technical mistakes but incentive mistakes: the party who guards a system is not the party who suffers when it fails, and controls are often designed to move liability rather than reduce harm. Before proposing a control, ask who pays for it, who benefits, who carries the loss when it fails, and what equilibrium the people involved will settle into. A design that fights the incentives of the people who must operate it will decay; a design that aligns them tends to hold.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Give each failure's loss to the party who can prevent it**, so whoever controls the mitigation also pays when it fails, instead of letting the designer push risk onto customers.
- **Before proposing a control, map the incentives**: who pays for it, who benefits, who carries the loss, and which equilibrium the operators will settle into.
- **Change the game when cooperation fails**, using contracts, law, reputation or repeated interaction, because a one-shot dilemma cannot be fixed from inside it.
- **Put detection duties with someone who gains by finding problems**, or add an independent monitor, whenever the operator loses money by noticing fraud or bugs.
- **Run coordinated disclosure with credit and competitive bounties**, and treat researchers well, since badly treated finders may sell the bug to brokers instead.
- **State and fund a support and update lifetime** for every product with software in it, matching the legal minimum and what buyers would reasonably expect.
- **Make the private option the default**, because defaults decide outcomes and buried controls or click-through consent protect almost nobody.
- **Test ranking, ad and reputation mechanisms for what they reward**, including gaming, extreme content and skewed audiences, not only for revenue, and assume they will be gamed.

### Red flags

- The party that designs or operates a control does not bear the loss when it fails (vendor sets fraud rules, customer pays).
- Dispute processes that presume the customer is wrong because the system is "secure".
- A security feature whose main effect is to authenticate accessories, block compatible clients, or restrict data export.
- Security decisions pushed onto end users (certificate warnings, unexplained permission prompts) because handling them centrally would cost the vendor.
- A detection duty given to someone who loses money by detecting (fraud, click fraud, own-code bugs).
- No vulnerability disclosure policy, legal threats against reporters, or bounties far below what brokers pay for the same bug class.
- No stated support or update period for a product with software in it.
- Privacy-protective settings off by default, or consent flows designed to be clicked through.
- Loss or threat statistics quoted from a source that sells the remedy.
- Ranking or ad delivery optimised only for engagement or revenue, with no test for what content or audiences it favours.
- One-shot interactions between strangers with no reputation, escrow or recourse.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Who carries the loss for each failure mode (fraud, breach, outage) and who can reduce it | Liability and refund rules in code and terms; logging that lets the liable party investigate | Each failure mode has a named owner who also controls the relevant mitigation |
| Vulnerability disclosure and bounty policy | `security.txt`, intake channel, triage workflow, safe-harbour wording, credit | A test report reaches triage; response times are tracked |
| Support and update lifetime for shipped products | Update channel, signing, end-of-support notices | Lifetime is stated and meets legal minimums for the market |
| Interoperability and data export stance | Open formats, export APIs, documented protocols | No security check exists solely to block compatible third parties; export round-trips |
| Privacy defaults | Data minimisation, privacy-preserving defaults, clear consent | Default configuration collects only what the feature needs |
| Mechanism design for ranking, ads, auctions or reputation | Auction format, quality scores, anti-collusion and anti-gaming checks | Simulations or audits for gaming, extreme-content bias and discriminatory delivery |
| Where detection duties sit | Independent monitoring or third-party reporting where the operator profits from not seeing | Detection metrics reviewed by someone without the conflicting incentive |

## Core vocabulary

- **Marginal cost pricing.** In a competitive market the price settles at the cost of producing one more unit. For information that cost is close to zero, which is why so much online is free and paid for by advertising or a parallel market.
- **Externality.** A side effect of a transaction that falls on someone outside it. Positive (published research) or negative (pollution). An insecure machine on the Internet is a negative externality: its owner saves effort while others absorb the botnet traffic, spam and fraud.
- **Pareto improvement and Pareto efficiency.** A change that makes someone better off and nobody worse off is a Pareto improvement; an allocation with none left is Pareto efficient. It is a weak test (both perfect equality and total dictatorship pass), so use it to spot clear waste, not to judge fairness.
- **Market power.** How close a seller is to a monopolist: a price setter rather than a price taker. A monopolist restricts supply to raise price, which wastes value (empty apartments at a high rent).
- **Price discrimination.** Charging each buyer what they will bear, extracting the consumer surplus. It depends on market power and on information asymmetry. Modern systems price-discriminate on what the platform knows about the individual, which is a core economic driver of data collection.
- **Surplus.** The gap between what a buyer would pay and what they do pay. Lock-in and profiling let sellers capture it.

## Why information markets concentrate

Four forces each push toward a dominant firm, and together they almost guarantee one:

- **High fixed, near-zero marginal costs.** Competitors undercut each other toward zero (the encyclopedia went from a costly set of volumes to a cheap disc to free), so survivors move to ads or aftermarkets.
- **Network externalities.** Value grows faster than the number of users. Two-sided markets (developers and users, advertisers and readers, buyers and bidders) tip quickly to one winner. The feedback also runs in reverse: a platform losing users can collapse fast.
- **Supply-side scale.** Incumbents have data volumes and A/B-testing capacity newcomers cannot match.
- **Technical lock-in.** Switching costs (retraining, converting files, rebuilding integrations) deter migration. The human part usually outweighs the tool part.

Consequence for buyers: people buy from the vendor they expect to win, not the best product. Consequence for security: platform vendors race for dominance first and add security later.

## Lock-in

- The value of a software firm roughly equals the total switching cost of its customers (Shapiro and Varian). If switching costs exceed what the customer would save, the vendor can raise prices.
- Prices fall when a credible substitute cuts switching cost (cloud office suites forced desktop suite prices down), and vendors respond by moving customers to subscriptions and holding their data.
- Lock-in persists in complementary assets even as each device wears out: the laptop, the music library, the printer and the habits keep each other in place (from the 2nd edition).
- Many security mechanisms exist to control compatibility. Then the "attacker" is the device owner or a competitor making compatible products, not a criminal. Treat any feature that authenticates accessories, cartridges, file formats or clients as a possible lock-in mechanism and ask whose interest it serves.
- Locking down too hard can backfire: platforms often succeed because outsiders find the killer application (the open IBM PC beat the closed Mac).
- Many jurisdictions grant a right to reverse-engineer for interoperability; incumbents use cryptography and cloud services so the right is hard to exercise in practice.
- Modern lock-in is ecosystem-wide: mail, documents, calendar and storage from one vendor; heavily customised SaaS (CRM, logging, finance) that becomes impossible to leave; whole functions outsourced. Data export alone does not remove the switching cost.
- Current note: the EU Data Act (applying from 2025) adds cloud-switching and data-portability obligations, and the Digital Markets Act (2022) imposes interoperability duties on designated gatekeepers.

## Asymmetric information

- **Market for lemons** (Akerlof). When buyers cannot tell good from bad, the price falls to the value of the bad, and good sellers leave. Security products are a lemons market: customers cannot evaluate them, so they buy the cheapest or the best marketed.
- Antivirus kept selling long after malware authors routinely tested against every product before release; patching gives more protection per dollar. That people still buy is itself a symptom of asymmetric information.
- **Adverse selection (hidden information)** versus **moral hazard (hidden action)**. Bad drivers may choose safe cars (adverse selection), or drivers of safe cars may drive faster (moral hazard). Both appear in security: careless firms buy more cyber-insurance, raising its price for careful ones; users who feel protected take more risk.
- **Risk compensation.** People adjust behaviour to keep their perceived risk constant. A control that makes users feel safer can shift harm rather than remove it (seat-belt laws moving deaths from occupants to pedestrians and cyclists).
- Asymmetric information tends to produce surveillance or rationing as the market's response (from the 2nd edition).
- Stakeholders misreport: police, intelligence agencies and security vendors talk threats up; software vendors, retailers and banks talk them down. Discount any loss figure by the incentive of whoever published it.

## Public goods

- A public good is non-rivalrous and non-excludable (air quality, national defence). Unregulated markets underprovide it.
- Parts of Internet security are public goods: self-protection benefits others, while insurance is a private good.
- When the bad actors are few and concentrated (by 2020 a handful of serious spammers and one dominant DDoS-for-hire service), central enforcement (finding and prosecuting them) beats asking every user to defend.
- Vulnerability markets and bug bounties partly reward discovery privately, but stockpiling of exploits by states leaves the collateral damage to industry (NotPetya).

## Game theory

- A strategy is an algorithm from game state to move. A **dominant strategy** is best whatever the other player does; a **Nash equilibrium** is a pair of strategies each optimal given the other (a local optimum; there may be several).
- **Prisoners' dilemma.** Each player's dominant strategy is to defect, yet mutual cooperation is better for both. In a one-shot game there is no fix inside the game: change the game itself, through law, contract, reputation or repeated interaction. Apply this to information sharing between firms, ISP cooperation on routing security, and coordinated takedowns.
- **Repeated games.** Tit-for-tat (cooperate first, then copy the other's last move) did well in Axelrod's tournaments. With noise, players get stuck in mutual defection when cooperation is misread, so build in occasional forgiveness.
- **Hawk-dove (evolutionary) games.** When fighting costs more than the prize, aggressive and docile types coexist in a stable mix whose share of aggressors falls as conflict gets costlier. Doves do better when they can recognise each other and interact preferentially.
- **Reputation systems** (marketplace ratings, ride-share and rental reviews) turn one-off encounters into repeated games and help honest parties avoid cheats. Design them knowing they will be gamed.
- **Tacit collusion.** Similar market structures produce cartel-like pricing without any agreement, because undercutting triggers punishment. Algorithmic pricing makes this a computer-science problem as much as a legal one.
- Models of insurgent cells and network decapitation show that removing highly connected nodes fragments a network, and that cells are the natural response to repeated decapitation. Smaller, more homogeneous groups defend better where solidarity is needed.

## Auction theory

- Five classic formats: English (ascending), Dutch (descending), first-price sealed bid, second-price sealed bid (Vickrey) and all-pay.
- **Strategic equivalence:** Dutch equals first-price sealed bid; English equals Vickrey. In a second-price auction bidding your true value is optimal; in first-price or Dutch, shade your bid.
- **Revenue equivalence:** under ideal conditions (risk-neutral, independent bidders, no collusion, highest bidder wins) all well-behaved formats raise the same expected revenue. So design for the ways your conditions are not ideal.
- What goes wrong: bidding rings (first-price auctions resist them better, since one defector breaks the ring), entry detection (visible preparation reveals who is bidding), entry deterrence (pre-announced topping bids), risk aversion, signalling through bid digits, and budget constraints.
- **Ad auctions** rank bids by bid times estimated quality and charge second-price on that rank. When quality means clickthrough, viral or outrageous ads pay less, so revenue optimisation pushes toward extreme content. Delivery optimisation can also skew who sees job, housing or political ads by gender or race, deliberately or not. Recommender systems optimised for time on site bias toward anxiety and outrage.
- When you build ranking, matching or pricing mechanisms, test them for the content and fairness outcomes they reward, not only for revenue.

## The economics of security and dependability

The founding observation of the field (around 2000 to 2002) was that systems fail where the guardians are not the people who bear the cost. Security is often a power relationship: whoever defines what "secure" means in a system will tend to define it in their own interest, and sometimes users would be better off with no mechanism than with one that dumps risk on them.

- UK banks that could tell customers disputing card transactions they must be mistaken or lying spent more on security and suffered more fraud than US banks that carried the liability: staff who knew complaints would be dismissed became careless (from the 2nd edition). Put the liability on the party that can fix the problem.
- Early users would not pay to stop viruses whose payload attacked a big vendor rather than themselves (from the 2nd edition). People protect what they lose, not what others lose.
- Hospital systems bought by administrators served administrators' needs and neglected patient privacy.

### Why platforms ship insecure

- In a race for platform dominance, shipping early and fixing later is rational. The vendor must court complementers (app developers), and security gets in their way, so early platforms let everything run with full privilege.
- Once dominant, the vendor adds security, but much of it serves the vendor: lock-in, content protection, control of new markets. Expect "poor security, then security for someone else". More effort went into protecting premium video than users' card numbers.
- Vendors push security management costs onto users. TLS left certificate judgement to the user because the alternative (SET) would have made banks issue certificates to every customer; the result was phishing and an insecure card-not-present payment system with everyone dumping liability.
- Lock-in markets look like "bargains then rip-offs" to buyers (cheap printer, expensive cartridges) and "easy then hard" to developers.
- Network effects apply to bads: attackers target the most common platform, so the more expensive minority platform gets better security and less software.
- Mass-market platforms do improve with sustained investment: secure-coding training, testing, static analysis and regular patching reduced the number and lifetime of exploitable bugs.

### Managing the patching cycle

- Under an idealised model where bugs are independent and found at random, open and closed systems are equally secure, since openness helps attackers and defenders equally; whether a real system behaves this way is an empirical question (from the 2nd edition).
- Early argument against disclosure: with many latent bugs, fixing one barely changes an attacker's chance of finding another. Evidence went the other way: disclosure made vendors fix faster, and disclosed vulnerability rates fell over time (OpenBSD). Software can improve with age.
- The settled practice is **coordinated disclosure**: report privately, give the vendor time to patch, then publish with credit. It was helped by CERT-mediated sharing, commercial vulnerability brokers, and vendor bug bounties.
- After Stuxnet, governments stockpile vulnerabilities and brokers pay seven figures for zero-click mobile chains. Vendor bounties now compete with these prices. Researchers who are treated badly may sell elsewhere, so keep them on side.
- High exploit prices create supply-chain risk: there has been at least one case of a volunteer deliberately contributing vulnerable code to a widely used open-source project. Open-source bugs are also turned into exploits faster, so attackers target them more.
- A vulnerability's life now includes covert exploitation, rediscovery, patch, and continued exploitation of unpatched systems. Embedded and widely reused components (Linux in TVs, cars and air conditioners) mean too many downstream firms to trust them all with advance notice.
- Current note: software supply-chain attacks (malicious packages, compromised maintainers such as the 2024 xz backdoor) are now a mainstream threat; SBOMs, signed provenance and dependency review are standard responses, and the EU Cyber Resilience Act adds mandatory vulnerability handling and reporting for products with digital elements.

### Structural models of attack and defence

- Defence can depend on the **weakest link** (the laziest family maintaining a flood wall), the **best shot** (one champion), or the **sum of efforts** (taxes paying an army). Sum of efforts is the most efficient, weakest link the least.
- Software mixes all three: correctness is weakest-link (one careless programmer), testing is sum-of-efforts, and architecture is often best-shot (one strong security architect). Adding people makes sum-of-efforts systems stronger and weakest-link systems weaker, so as teams grow, hire more testers and fewer but more competent programmers.
- Where defences bring only private benefit, weakest-link becomes low-hanging fruit: attackers harvest whoever has the weakest password or the softest merchant.
- Other models: epidemic models of malware spread (less relevant now that wormable bugs are rarer), timing games such as FlipIt, and network models where a few highly connected nodes hold the graph together.
- An agency with both offensive and defensive missions will stockpile vulnerabilities rather than disclose them if it can ignore the costs that fall on others.

### Lock-in, tying and DRM

- Firms have spent decades making it hard for customers to leave and easy for competitors' customers to defect: file-format wars, network protocol exclusion, then adversarial interoperability (reimplementing a protocol without permission) as the counter.
- Tying uses security to control complementary markets: authenticated ink cartridges, DRM that binds media to devices.
- Moving control of a file from the machine's owner to the file's creator (rights management for documents and email) multiplies switching costs, because migrating now needs every correspondent's cooperation.
- Lobbying for mandatory DRM shifted power in the music supply chain from labels to the concentrated tech platforms, as economic analysis predicted; fighting a largely imaginary threat cost the incumbents their position. Streaming has since made copying much less relevant.

### Antitrust and competition policy

- Monopoly in tech now spans the ad ecosystem, operating systems and cloud. Moats include network effects and lock-in, but also patents, regulatory capture and data control.
- US law narrowed toward consumer-price effects; European law forbids using dominance in one market to win another and stresses competition both for and in the market. Regulators look at multihoming, switching, interoperability, data portability and aftermarkets.
- Tying spare parts and planned obsolescence are regulated in Europe. The EU Sales of Goods Directive (2019/771) requires sellers of goods with digital elements to supply updates for at least two years and for as long as a customer would reasonably expect (likely around ten years for cars and white goods). Plan support lifetimes for embedded and connected products accordingly.

### Perversely motivated guards

Guards often have an incentive not to see:

- Police discourage reporting of online crime, so recorded crime appears to fall.
- Banks prefer prescriptive anti-money-laundering rules (tick-box due diligence) over actually knowing their customers.
- A payment provider that detects a new fraud pattern now owns the loss, so it waits for others to find it.
- A dominant ad platform that fights click fraud harder earns less.
- A vendor that looks harder for its own subtle bugs must fix more and ship later; static analysis is cheap only from day one (where you might as well choose a memory-safe language such as Rust).
- Security managers once had to frighten boards about outside hackers to fund controls against insiders; audit-firm control frameworks may optimise for the executive rather than the shareholders, so executive fraud goes unseen while users suffer password rotation and paper receipts.
- Data whose disclosure would embarrass the powerful (parliamentary expenses) may be under-protected because nobody budgets for it.

Lesson: when assigning a detection or reporting duty, check whether finding the problem hurts the finder. If it does, move the liability or add an independent party with the opposite incentive.

### Economics of privacy

- **Privacy paradox:** people say they value privacy but give data away cheaply. Roughly a third describe themselves as fundamentalists, a third as unconcerned and a third as pragmatists, yet behaviour shows little care. Privacy-enhancing products have mostly failed commercially.
- Economic views of privacy range from secrecy and seclusion, through privacy as a way of organising society, to privacy as an information market where consumers should hold rights in data about themselves.
- Monopoly raises both incentive and opportunity for price discrimination, and profiling is how firms learn willingness to pay. This, more than malice, drives data collection.
- Count the externalities of intrusion: a sales campaign that sells to 3 people and annoys 80 has social costs beyond the 3 sales.
- Three compounding factors: many different harms (discrimination, fraud, stalking, intimate-image abuse); context effects (stressing privacy guarantees made subjects disclose less, while a playful, disreputable-looking site made them disclose about twice as much); and industry design that keeps privacy risks non-salient (anodyne privacy policies, consent banners that give an illusion of control).
- People react to sudden losses, not gradual erosion, and habituate to conditions they believe they cannot change (from the 2nd edition). By 2015 surveys showed learned helplessness: large majorities valued control of their data, very few trusted institutions to protect it, and few acted.
- For product design: defaults decide outcomes, so make the private option the default rather than a buried control.

### Organisations and human behaviour

- Organisations swing between complacency and panic: a low fraud rate breeds neglect until attackers notice; abuse is denied or blamed on customers until it reaches the press; then money is spent for a year or two and attackers move to the next victim. Anticipate this cycle.
- Managers decide on loyalty, authority and personal incentives as well as efficiency (Herbert Simon). Principal-agent and public-choice analysis explain much apparent irrationality; bureaucracies tend to evolve to minimise blame.
- Competition matters more than public versus private ownership: a dominant private firm behaves internally like a government department.

### Economics of cybercrime

- Rational-choice models of crime (rewards versus punishments) explain part of offending; criminology adds that offending clusters, starts young, and persists longer the earlier it starts.
- Situational crime prevention (design spaces so intruders are noticed and challenged) transfers to system design.
- Offenders use minimisation stories to justify harm; cyber-criminals and hacktivists do the same, and so do firms dumping fraud losses on customers.
- Target choke points, not replaceable foot soldiers: arresting a street-level boss changes nothing, while removing a scarce enabler (a key technician, a payment channel) does. Many cyber-criminals progress from gaming to cheating to selling and coding cheats to malware; interventions at that line work. Targeted search ads warning UK users that DDoS-for-hire is illegal halted the growth of such attacks compared with the US.
- Crime patterns stayed stable through the 2010s despite technology changes; most acquisitive crime is now online fraud, while policy responses lag.
- A single disclosed breach causes a small, short stock-price dip; repeated breaches erode investor confidence longer. Breach-notification laws made breaches insurable events.
- Measure losses by method of attack and by sector, and distrust figures from parties with an incentive to inflate them.

## Related

- `../Opponents/opponents.md` — the cybercrime ecosystem and attacker economics this chapter builds on.
- `../PsychologyAndUsability/psychologyAndUsability.md` — behavioural biases behind the privacy paradox and offender minimisation.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — liability, internal controls and audit-firm incentives in practice.
- `../../InDepth/CopyrightAndDRM/copyrightAndDRM.md` — DRM, tying and the music-industry power shift in detail.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — privacy regulation and public-choice economics.
- `../../PoliticsAndManagement/SecureSystemsDevelopment/secureSystemsDevelopment.md` — vulnerability lifecycle and patch management.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — cyber-insurance and long-term software support.
