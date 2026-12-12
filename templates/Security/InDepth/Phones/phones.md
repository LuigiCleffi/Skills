---
name: security-phones
description: "Security of phones, telecom networks and mobile app ecosystems: toll fraud and metering attacks, in-band and SS7 signalling abuse, insecure PBXs and voicemail, feature interaction, VOIP, frauds by phone companies and billing, GSM through 5G authentication and their weaknesses, IMSI catchers and downgrade, SIM swap and SIM-jacking, Android and iOS platform security, permissions, mobile malware, ad and tracking SDKs, pre-installed apps, and revocation in app design, based on Chapter 22 (Phones) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when building or reviewing a mobile app, choosing SMS or phone-based authentication or account recovery, integrating third-party SDKs, requesting permissions, storing keys on a device, designing lost-or-stolen-phone handling, building VOIP or telephony features, or relying on caller ID, or when the user mentions SMS OTP, SIM swap, SS7, IMSI catcher, Android permissions, Keystore, Secure Enclave, App Store review, sideloading, ad SDK, STIR/SHAKEN, PBX, or premium-rate fraud."
---

# Phones

Phones are now the main way people reach the Internet, the anchor for account recovery and second-factor authentication, and the platform for an immense app economy. Their security depends on two questions: has the network identity been compromised (a wiretap, SS7 abuse, a SIM swap), and has the device been compromised (malware, a rooted OS, a hostile app or library)? Historically the first dominated; now the second does. Telecom history repeats one pattern: each new feature or business model (premium rates, deregulation, roaming access, app stores, ad networks) opens new abuse, defences arrive late, and operators protect their own revenue rather than their customers. Design apps and authentication flows assuming the phone number is weakly bound to the person, the device may be untrustworthy, and the SDKs you embed act in their own interest.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Treat a phone number as weakly bound to its owner**: prefer passkeys or app-based authenticators, and keep SMS as a fallback that alone never recovers a valuable account.
- **Authenticate the endpoint, never its claimed identity**, and before trusting a callback or caller check, list every feature that can forward, bridge, or relocate the call.
- **Keep device keys non-exportable in the platform keystore or secure enclave**, and put sensitive files in the strictest data-protection class.
- **Request the minimum permissions at the moment of need with a reason**, and audit the merged manifest, including permissions libraries pull in.
- **Vet and pin every third-party SDK** for what it collects, which permissions it inherits, whether it loads remote code, and how it is configured for children.
- **Design revocation as carefully as the happy path**: fast blocking of a lost or stolen phone, secure re-enrolment, backup restores, and removing control when ownership ends.
- **Keep control signals out of any channel users can write to**, and send all app traffic, including update checks, over HTTPS.
- **Lock down telephony features**: no default PINs, strong unique SIP credentials, limits on premium and international destinations, and alerts on unusual call volume.

### Red flags

- SMS or voice OTP as the only second factor, or as the account-recovery channel for valuable accounts.
- Caller ID, callback to a number, or "the call came from the registered phone" used as authentication.
- Default PINs on voicemail, PBX, or devices; DISA or remote maintenance enabled without strong, unique credentials.
- SIP/VOIP endpoints with weak credentials or no limits on international or premium calls.
- Control signals sharing a channel with user-controlled data.
- Proprietary or secret cryptography in a device or protocol.
- Plain HTTP fetches from mobile apps, including for update or config checks.
- Keys stored in app files or SharedPreferences instead of the platform keystore or secure enclave.
- Permissions requested up front, more than needed, or inherited silently from SDKs.
- Third-party SDKs added without review of data collection, remote code loading, or children's-privacy configuration.
- Sensitive screens with no overlay or accessibility-abuse defences.
- No plan for a lost or stolen phone: no remote session revocation, no re-enrolment flow, no handling of OEM backup restore.
- Companion apps that keep control of a physical asset after ownership or rental ends.
- Device identifiers used for tracking without consent, or stored where other apps can read them.
- Assuming a factory reset erased secrets on second-hand or returned devices.
- Relying on an operator's goodwill to reverse fraudulent charges or prevent SIM swap.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Authentication and recovery factors | Passkeys or app-based authenticators; SMS only as a fallback, with SIM-change signals checked where the operator offers them | Tests that recovery cannot complete via SMS alone for high-value accounts; review of fallback paths |
| Key storage on device | Platform KeyStore or Secure Enclave, non-exportable keys, user-presence where appropriate | Tests that keys are hardware-backed when available and unusable by other apps |
| Permissions | Minimum set, requested at point of use with rationale; merged manifest audited | Review of final manifest including SDK permissions; tests of denied-permission behaviour |
| Third-party SDK policy | Allow-list of vetted SDKs, pinned versions, tracking disabled by default, child-directed settings | Network traffic audit of release builds; review of each SDK update |
| Transport security | HTTPS for all traffic, certificate validation, no cleartext exceptions | Automated check that cleartext traffic is disabled; tests against a proxy |
| Lost or stolen device handling | Server-side session and token revocation, fast blocking from multiple signals, secure re-enrolment | Abuse-case tests: stolen phone, restored backup on new phone, old device reappearing |
| Data at rest | Strictest file-protection class for sensitive data; wipe of secrets on logout and reset | Tests on device images after logout and reset |
| Sensitive UI protection | Overlay and accessibility-service detection, secure flags on screens with secrets | Tests with an overlay app and screenshot attempts |
| Telephony features | Strong SIP credentials, outbound call limits and destination blocks, fraud alerts | Tests of blocked premium and international routes; alert firing on simulated toll fraud |
| Lifetime of companion apps for devices | Support period defined and met; access revoked when ownership or rental ends | Review of support commitments; tests that former users lose control |

## Why phones matter for security

- Billions of adults own phones; most are smartphones. New connected devices (speakers, cars, watches) run the same platforms and share their weaknesses.
- Phones are the bedrock of authentication: password reset by SMS means whoever can steal an SMS can often move money.
- Other critical infrastructure depends on mobile networks (field engineers restoring power, emergency calls once VOIP lines fail in a power cut).
- Phones empower poor populations with banking and information, and also enable surveillance and control.
- Abuse of communications is old: postal and telegraph systems were gamed for free messaging and early race results, and laws never stopped it. Expect the same of any new channel.

## Attacks on call metering

- Every metering mechanism invites creative fraud: mimicking coin-drop sounds, giving operators someone else's number, payphone signalling bugs that dropped the payphone warning, "magic buttons" faking coin pulses, and counterfeit chip phone cards from weak early designs.
- Clip-on: attaching to someone else's line to steal service. A phone company that denied clip-on was possible kept billing victims; one family was convicted of harassment almost certainly caused by a neighbour tapping their line to evade police. Lesson: when an operator's doctrine says an attack is impossible, the victims carry the cost and evidence gets suppressed. Some operators authenticated customer equipment before giving dial tone, which works.
- Cordless phones: most just sent a serial number; DECT's proprietary crypto (weak block cipher, weak stream cipher, poor random numbers, middleperson and replay flaws) was broken once reverse-engineered. A cordless phone gives no protection against a capable nearby attacker.
- Social engineering: a caller posing as the operator gets the victim to "correct" their calling-card number and PIN.
- Premium-rate numbers created a cash-out path; tricking people into calling them (pager messages, fake emergencies, numbers that look domestic but are foreign premium destinations) was the rehearsal for phishing. Broadcasters were fined for phone-in votes on pre-recorded shows. The largest scams are often run by respectable firms.

## Attacks on signalling

- In-band signalling carried control tones on the voice channel, so anyone who could whistle or generate the right tone (blue boxes) could seize trunks and route free calls. Phreaking fed early hacker and personal-computing culture, with an ideological edge against monopolies tied to state wiretapping.
- The fix was to move signalling out of band (SS7) on a network subscribers could not reach. That forced attackers to become insiders. Lesson: never mix control and data in one channel the attacker can write to.
- SS7 is now being opened up: operators sell SS7 access to companies such as bulk-SMS providers, and roaming partners are trusted. An attacker with access can claim the victim has roamed into their network, receive the victim's SMS, then trigger password reset; this has been used to drain bank accounts and by states to track dissidents abroad. SS7 firewalls help, but forensics for a single victim is hard. Treat SMS as interceptable by organised criminals, not just nation states.

## Attacks on switching and configuration

- Programmable exchanges brought hacking via less-guarded administrative machines on the same LAN, giving access to switches and subscriber databases: unlisted numbers, silent call forwarding, rigged radio phone-ins.
- Foreign intelligence agencies use switch compromise for remote wiretaps; countries that import switching equipment should assume the supplier's government knows its flaws.
- Many real attacks are by insiders who configure free calls or rig promotions.
- Social engineering dominated famous intrusions; spending on technical protection is wasted if a phone call can get staff to lower defences or reveal information.

## Insecure end systems

- Voicemail with default PINs was hacked by journalists in a scandal that closed a national newspaper and led to prosecutions and a public inquiry. Never ship default PINs or passwords; force a change at setup.
- PBX dial-through fraud: direct inward system access lets staff dial in with a PIN and call out at corporate rates. PINs leak, default and engineering passwords stay unchanged, and backdoors are assumed. Criminals refile calls through victim PBXs both to save money and to avoid interception, sometimes chaining through PBXs in other countries so the cross-border leg looks innocuous. Victims get little help from police or operators. Losses run to billions a year, about half now via VOIP.
- Organisational gap: telecom managers know little about security and security managers little about phones. Merge them as telephony moves onto the data network.
- Premium-SMS malware on phones (from 2006) cashes out by texting premium numbers.
- As phones gate voting, building entry, parole checks and payments, caller-ID spoofing, SMS spoofing and signalling attacks gain value. Do not use caller ID as authentication.

## Feature interaction

- Features that are safe alone combine into attacks:
  - Prison collect-call systems with a selectable language prompt let inmates record a fake prompt as their "name", tricking called PBXs into accepting.
  - Directory enquiries that connect the call defeat call barring and hide numbers from bills.
  - Call forwarding lets a fraudster have the victim dial a code that diverts the bank's verification callback to the attacker.
  - Conference calls and forwarding defeat home-curfew checks based on caller ID.
- Lesson: when a control relies on endpoint identity (caller ID, callback), enumerate every feature that can relocate or bridge the endpoint.

## VOIP

- Nearly all calls now cross IP networks. SIP has had protocol flaws, but most attacks exploit poor configuration: PBXs receive huge volumes of registration attempts followed by calls to expensive destinations.
- Robocalls hide caller ID more easily over VOIP; US regulation required STIR/SHAKEN caller authentication from 2021.
- Emergency calling over VOIP is hard: packets can come from anywhere, nobody guarantees quality of service, and the service dies with mains power, so the mobile network is the real emergency fallback.
- Lock down SIP endpoints: strong unique credentials, no anonymous registration, geographic and cost limits on outbound calls, and alerting on unusual international call volume.

## Frauds by phone companies and billing

- Cramming: a rogue operator bills small charges to numbers it has seen, because inter-carrier billing assumes carriers trust each other, and the customer's carrier gets a cut so has no reason to query. Victims without influence rarely get charges reversed, and operators have sold "insurance" against fraudulent charges, a regulatory failure.
- Implied consent traps: agreeing to a callback or pressing a voice prompt can count as accepting premium charges.
- Slamming: switching a subscriber's provider without consent; a major carrier was fined for forging customer signatures. Some providers let customers freeze their carrier choice (from the 1st edition).
- Premium-rate blocking was evaded by disguising premium numbers as international ones, protected by an international agreement against selective blocking. Short termination (from the 1st edition) routed calls to a small country's numbers via a fallback carrier to somewhere else entirely: a fallback mechanism used as an attack vehicle. Rate cards became so complex that people profited by calling premium services at discounted rates, and operators sued them.
- Fly-by-night carriers (from the 1st edition) collect from subscribers then vanish before interconnect invoices arrive.
- Billing design flaws (from the 2nd edition): a call record is created only when the call ends, so a stolen phone can host a conference call for hours and be discarded before the alarm fires; inter-carrier settlement has little audit or non-repudiation. Proposed fixes included hash-chain tick payments released during the call, letting subscribers cap spending, but stakeholders who profit from opaque pricing had no incentive to adopt them. Phone companies should not act as banks without bank-grade regulation.
- Operators took a cut of payments for parking, tickets and goods via SMS; malware on phones then paid for things too. Both major mobile platforms now forbid ordinary apps from sending or reading SMS.

## Security economics of telecoms

- High fixed costs and near-zero marginal costs push toward dominant firms; markets moved from state monopolies to regulated competition, and competitive segments' prices collapsed (apps made international calls free).
- Result: confusion pricing, churned bundles, introductory discounts that later rise. Operators have never felt a duty of care to customers; build your own protections rather than relying on theirs.

## Mobile networks: 1G and cloning

- Analog phones sent their serial numbers in clear and voice unencrypted. Criminals captured serials, cloned phones for call-sell operations, and used "tumblers" that changed identity per call to evade police. Fake base stations harvested serials from passing traffic.
- Operators responded with fraud detection (impossible movement, sudden volume) and RF fingerprinting of individual transmitters.

## GSM (2G)

- The SIM holds the subscriber identity (IMSI) and a secret key shared with the home network; the handset has its own serial (IMEI). The home network issues challenge, expected response and cipher key triplets to the visited network, which challenges the SIM and then encrypts the air link.
- Weaknesses and lessons:
  - Secret algorithms leaked or were reverse-engineered and broken (the original authentication hash and the A5 ciphers). Kerckhoffs' principle: rely on secret keys, not secret designs, and get public review before shipping millions of units (from the 2nd edition).
  - The network is not authenticated to the phone, so fake base stations (IMSI catchers, StingRays) are routine police tools, now buildable with cheap software radios.
  - Backhaul between base stations and the core often runs unencrypted because operators have no incentive to switch encryption on, enabling bulk interception and theft of authentication triplets.
  - Temporary identities (TMSI) for location privacy are defeated trivially by IMSI catchers.
  - A5/1 can be broken in under a second with commercial kit; the export variant A5/2 almost instantly. Cipher negotiation is in clear, so an attacker can force a weaker cipher, and even do so after the fact: record an encrypted call, then lure the phone to a fake base station, replay the old challenge to make it derive the same key under a weak cipher, crack it, and decrypt the recording.
  - Lawful-intercept features are a target: in the Athens Olympics affair, unknown parties subverted an operator's built-in wiretap function to tap the national leadership's phones, and the operator and its vendor were heavily fined.
- Crime shifted rather than vanished: cloning stopped, so criminals bought phones with stolen cards or identities, bribed insiders, stole handsets (with corrupt shops reprogramming IMEIs), and used prepaid phones for anonymity. Changing a SIM without changing the handset still links calls through the IMEI; anonymity needs real understanding of how networks log.
- Who gained (from the 2nd edition): operators got rid of cloning losses; criminals moved to other frauds; large intelligence agencies kept access; police found prepaid phones harder; subscribers got protection from casual eavesdropping but found it harder to dispute bogus bills, since the operator could claim their SIM made the call. Cryptographic authentication that protects the provider can shift liability onto the customer.

## 3G, 4G and 5G

- 3G: public, long-studied block cipher (Kasumi), 128-bit keys, integrity as well as confidentiality, protection from handset to core rather than to the base station, mutual authentication with a sequence number to stop replay, and a defined lawful-intercept interface. Bulk air-link eavesdropping became harder, but IMSI catchers still work by forcing fallback to 2G.
- 4G: all-IP core and much higher data rates, but encryption was pulled back to the handset-to-base-station link (applications now encrypt end to end anyway). Weaknesses: whoever takes over a base station or mobility management entity can monitor local traffic; device identity is sent in clear or weakly masked; the home network delegates authentication to the serving network; Diameter replaced SS7 but carries the same inter-operator trust and regained abusable functions under business pressure.
- RCS (the telco replacement for SMS) offers chat features without end-to-end encryption, and early deployments were misconfigured.
- Keeping phone security weak for intelligence purposes backfired when a foreign service compromised push-to-talk phones of counterintelligence agents.
- 5G: small cells, a centralised unit and access management function, and the subscriber identity sent encrypted to the home network's public key, which should defeat simple IMSI catchers. Fake base stations can still downgrade devices and drain batteries of low-power devices. The core moves into the cloud, including lawful-intercept functions, so configuration errors could expose everything and cloud providers' governments may serve warrants on them. Tussles include net neutrality, vendor trust (several countries restricting Huawei equipment over supply-chain risk), and telecom versus computing culture in operators.
- Future generations promise edge clouds near users, which will move active processing closer to the network edge.
- Current note: 2G and 3G shutdowns are under way in many countries, and Android lets users disable 2G to block downgrade attacks; where your threat model includes IMSI catchers, advise users and enterprise device policies to do so.

## General failings of mobile operators

- SIM swap: persuading or bribing operator staff to move a victim's number to a new SIM, then taking over accounts via SMS reset. Used against bank and crypto-exchange customers and celebrities' social accounts. Operator responses are patchy; optional protections let operators blame customers who did not opt in. Countermeasures exist: a designated second SIM to approve replacements, and telling relying parties when the SIM changed (for example by returning a hash of the IMSI with OTP delivery), but few operators offer them.
- SIM-jacking: over-the-air SIM update features left many SIMs hijackable; operators claimed only signed code could run, then governments were found using it for surveillance.
- Network injection: operators are compelled in many countries to serve police malware to a target when their browser fetches an unencrypted URL. Use HTTPS everywhere, including for update checks.
- Operators lost control of services to app platforms and became commoditised bit-carriers, which weakens their incentive to invest in customer security.
- Current note: NIST SP 800-63B treats SMS and voice OTP as a restricted authenticator; prefer passkeys (WebAuthn) or app-based authenticators, and never use SMS alone for account recovery of high-value accounts.

## Platform security: how we got here

- Before the iPhone (from the 2nd edition): security was fragmented across chip designers, foundries, handset makers, OS vendors and operators, each passing responsibility to the next. The leading smartphone OS accumulated hundreds of viruses a year before adding access controls and code signing, matching the economics pattern of shipping open first to attract developers, then hardening once dominant. Handset locking to carriers fed a grey market and legal fights over unlocking tools.
- Apple broke the operator's hold on the customer, made app development easy, and centred a semi-closed platform on its App Store; power moved from operators to platform owners. Android followed with an open platform. The two ecosystems converged. Apple's revenue model gives it more incentive to patch: iPhones get updates for at least five years, many Android devices for three or less.
- Phones contain many processors beyond the main CPU (for example DSPs) with their own vulnerabilities, and rich sensors enable side channels such as inferring PIN entry from motion sensors. Treat phone security as an ecosystem, not a list of features.

## Android

- Security model: three-party consent (user, developer, platform). Each app runs as its own user ID; app-private data is controlled by the app, shared storage by the user, and mandatory access control protects system data unless the device is rooted. The threat model assumes users will be tricked into installing malicious apps. Play Store apps are scanned, imperfectly.
- Store policies (a 30% cut, no adult content) push many apps to riskier channels: OEM deals, third-party stores and direct downloads.
- No user permission controls an app's Internet access, which suits advertising; firewall apps pose as VPNs to block traffic.

### App markets and developers

- Easy entry for novices; the SDK framework constrains developers usefully; store-pushed updates make app patching easy even though OS updates are fragmented.
- Fragmentation hurts apps that use hardware features (Bluetooth behaviour varied so much that contact-tracing apps struggled).
- For key protection, TrustZone was impractical across vendors, so developers used obfuscation. Use the platform KeyStore, which keeps keys in TrustZone or a secure element when available and blocks other apps from using them. Some regulators also require obfuscation against malware that roots the phone and impersonates the app.
- Identifier rules are inconsistent: some IDs need consent, others (MAC address, hardware fingerprint) did not.

### Bad implementations

- Factory reset often failed to erase flash properly, so buyers of second-hand phones could recover the account master token. Many carrier-locked phones are resold in developing countries; assume such devices may carry implanted remote-access tools.
- Vendor TEE implementations lag years behind mainstream software security: weak or no address randomisation, huge trusted computing bases, debug leaks, no execution prevention, side channels, and no good way to revoke vulnerable trusted apps. One vendor's design let any insecure trusted app map host memory and root the device.
- The largest problem is after-sales support: in one survey most active devices ran OS versions with known vulnerabilities. A library fix must pass through Linux, Android, the OEM and often the operator, each taking months and each able to drop it.

### Permissions

- Install-time approval of all requested permissions failed: few users paid attention or understood. Since Android 6, permissions are requested at first use, and successive releases restricted location (fine-grained, then background), other apps' metadata, MAC addresses (randomised), a single advertising ID, background sensor access, and call logs.
- Thousands of custom permissions defined by vendors, operators and others balkanise the model.
- Consent fails on comprehension and attention, for both users and developers. Many developers over-request permissions through confusion, helped by confusing, poorly documented APIs and a lack of fail-safe defaults, and copy code from forums. Request the minimum, at the moment of need, with a clear reason, and audit the merged manifest including permissions pulled in by libraries.

### Malware

- The Play Store has been the largest single source by volume; alternative stores in censored markets carry more. Apps can be born bad, become bad via a dependency, or be bought by criminals (one ring bought apps and used their user data to train ad-fraud bots).
- Most malware since 2012 is repackaging: a legitimate app plus a malicious rider, industrialised across many carrier apps. Riders root the phone, drop RATs, and monetise through premium calls (earlier) or ad fraud and data theft (later); they are usually obfuscated native code.
- Banking Trojans abuse accessibility services to draw overlays over banking apps and capture input; after SMS access was restricted, malware moved on to stealing authenticator app secrets. Treat accessibility-service apps as high risk and detect overlays in sensitive screens.
- State malware: commercial spyware implants; operator-level injection; trap websites; mandated doctored app versions in some jurisdictions.
- Permission bypasses without rooting: apps with permission to read a device identifier stored it on shared storage for apps without that permission; other apps used low-level system calls to read identifiers they were denied.

### Ads and third-party services

- Embedded SDKs for ads, social login and analytics run inside your app's sandbox with your permissions and can track users across apps. A popular document-scanning app shipped a new ad SDK that dropped Trojans.
- Thousands of advertising and tracking services exist; a large minority track across devices; most reserve the right to share data. Paid apps have fewer trackers, but a third of paid versions collected as much as their free twins.
- Trust runs both ways: ad libraries load insecure remote code and harvest data; app developers commit click fraud against ad networks.
- Most popular free children's apps potentially breached US children's privacy law through SDK configuration that developers never changed; some used SDKs whose own terms banned use in children's apps. GDPR enforcement against tracking SDKs has been weak.
- Vet every SDK: what it collects, what permissions it inherits, whether it loads remote code, how it is configured for children, and who owns it. Pin versions and review updates.

### Pre-installed apps

- Firmware from hundreds of vendors ships apps from OEM and operator partnerships, often outside the store, rarely updated (many unpatched for years), holding powerful custom permissions, collecting identifiers and location, and sometimes acting as Trojan loaders in cheap phones. Do not assume the device owner chose or controls everything on the device.

## Apple's ecosystem

- Apple led on usable fine-grained permissions but runs a closed, console-like model: sole hardware vendor, 30% of software and digital in-app revenue with arbitrary-seeming category rules, no competing stores, and paid developer accounts. This is now an antitrust issue.
- App review combines automated security testing with manual policy review, and only public APIs are allowed.
- Malware protection is the best of any mass-market platform; remote iOS exploits cost millions and are patched quickly once used at scale. For very high-value payment approvals, a dedicated iPad running only the bank's authenticator and kept locked away is a sound pattern.
- Workarounds:
  - Jailbreaks, including unpatchable boot-ROM exploits used by forensic kiosks sold to police; with the secure element they cannot defeat the passcode but can read data available after first unlock. Choose the strictest data-protection class for sensitive files.
  - Remote exploits bought by states to target dissidents, journalists and rivals; criminals have used them too. If someone may spend millions to compromise your phone, keep separate devices and keep the sensitive number private.
  - Enterprise certificates for in-house distribution were abused to bypass review by large firms and by porn, gambling and spyware apps.
  - No user control of per-app Internet access, and apps cannot see each other, so firewall apps can only block ad servers.
- Privacy abuse continues through ad SDKs, including in dating apps, VPNs and ad blockers; one ad SDK stole clicks across over a thousand apps with stealthy code.
- Permissions keep tightening (allow once, while-using location, restricted WiFi and Bluetooth location inference, opt-in advertising identifier), which also shifts ad-market power toward Apple.
- Platform owners make political decisions: both stores hosted an app that let men control family members' movements; one removed a protest-safety app while the other kept it. Contact tracing showed the platforms constraining what governments could build: Bluetooth proximity is a poor distance measure, and with adoption p the chance both parties run the app is p squared, so low uptake misses almost all contacts.

## Cross-cutting issues

- Smart speakers, watches, cars, thermostats and doorbells run the same ecosystems and inherit the same problems.
- Poorly engineered apps cause real harm when people trust them with money, relationships and safety. A car-rental control app let previous renters track, unlock and start cars months after return.
- Revocation is the problem developers forget. In one payment app design, about half the security effort went into stolen-phone handling: fast blocking from multiple alert sources, re-enrolment on a new phone the next day, who authenticates the victim (shop staff or a bank contractor), and interaction with OEM backup and restore. Work through the supply chain and the abuse cases, not just the happy path.
- EU sale-of-goods rules now require sellers to maintain digital components of goods for a reasonable period. Plan the maintenance lifetime of companion apps for physical products.
- Current note: the EU Cyber Resilience Act (adopted 2024) adds security-update obligations for products with digital elements, and the EU Digital Markets Act forces Apple to allow alternative app distribution in the EU.

## Summary lessons

- A century of cheating by customers and, since deregulation, by operators. Out-of-band signalling fixed one problem and growing complexity created many more; premium rates turned weaknesses into cash.
- GSM and its successors addressed communications security threats more than computer security threats, and the operators' interests more than customers'.
- In 2020 the dominant factor is the app ecosystems. Mobile platforms isolate apps better than laptops, but since most Android phones are unpatched, much of the real protection is done at the ecosystem level (store scanning, policy, revocation), not on the device.

## Related

- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — social engineering, phishing and consent fatigue.
- `../../Fundamentals/Opponents/opponents.md` — states, criminals and SIM-swap gangs.
- `../../Fundamentals/Protocols/protocols.md` — challenge-response, replay and downgrade in GSM and 3G.
- `../../Fundamentals/Cryptography/cryptography.md` — why secret, weak ciphers fail.
- `../../Fundamentals/AccessControl/accessControl.md` — Android and iOS sandboxing, TrustZone and secure enclaves.
- `../../Fundamentals/Economics/economics.md` — monopolies, confusion pricing and misaligned operator incentives.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — SIM swap and phone-based banking fraud.
- `../../InDepth/MonitoringAndMetering/monitoringAndMetering.md` — metering and billing fraud patterns.
- `../../InDepth/SideChannels/sideChannels.md` — sensor-based side channels on phones.
- `../../InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — Signal, enclaves and cryptocurrency exchanges targeted by SIM swap.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — fixed-network attacks and defences.
- `../../InDepth/ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — signals intelligence and jamming.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — lawful intercept, IMSI catchers and forensic kiosks.
- `../../PoliticsAndManagement/AssuranceAndSustainability/assuranceAndSustainability.md` — patching lifetimes and maintenance obligations.
