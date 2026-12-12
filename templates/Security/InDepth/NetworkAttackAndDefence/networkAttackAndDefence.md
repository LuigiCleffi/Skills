---
name: security-network-attack-and-defence
description: "Network attack and defence: perimeter versus zero-trust architectures, BGP and DNS security, denial of service and amplification, email authentication and spam, malware types and how it spreads and moves laterally, patching and endpoint tooling, firewalls and egress filtering, intrusion detection and its base-rate limits, SSH, WiFi, Bluetooth and VPN weaknesses, certificate authorities and PKI, and network topology, based on Chapter 21 (Network Attack and Defence) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing network architecture or service-to-service authentication, exposing a protocol anyone can call, configuring DNS, mail, TLS certificates, firewalls or VPNs, building detection or alerting, managing SSH keys, or handling IoT devices, or when the user mentions DDoS, BGP, DNSSEC, DoH, SPF, DKIM, DMARC, botnet, ransomware, lateral movement, firewall, DMZ, IDS, SIEM, zero trust, BeyondCorp, certificate transparency, or Let's Encrypt."
---

# Network Attack and Defence

Network security is practical engineering, built from many pragmatic fixes layered on protocols designed for a cooperative world that no longer exists. Defend it as a whole system: keep the estate patched and inventoried, filter at boundaries that make sense for your organisation, assume some machines will be compromised and limit what they can reach, detect what gets through, and automate the glue between tools. Choose deliberately between a hardened perimeter around things that cannot defend themselves and a zero-trust model where every service authenticates every user and device. Cryptographic protocols help, but at the periphery they are undermined by unpatched devices without user interfaces, and at the centre by the governance of certificate authorities.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Grant nothing for network location**: authenticate every user, device, and service on each call, and keep hardened perimeters only around systems that cannot protect themselves, such as industrial control networks.
- **Never let an unauthenticated party make you do work or hold state**: use stateless handshakes, keep replies no larger than requests until the client is authenticated, and rate-limit public endpoints.
- **Split the network into small segments per function** with explicitly allowed flows, so one compromised machine reaches as little as possible.
- **Keep an accurate device inventory and patch automatically**, scanning the network to find what is really there, because most incidents exploit known vulnerabilities.
- **Treat detection as monitoring, not blocking**, log centrally in UTC with port mappings, and tune alerts to base rates so false alarms do not bury real attacks.
- **Manage SSH keys and certificates centrally**, preferring short-lived credentials, and automate issuance, renewal, and fast replacement of every certificate.
- **Bind keys directly to what they authorise** rather than to personal names, use separate keys for separate purposes, and run a private on-premises CA for code signing and likely government targets.
- **Use cryptographic randomness for every nonce, token, and sequence number**, and configure only strong protocol versions and key-exchange groups.

### Red flags

- Access decisions based on source IP or "being on the internal network".
- Industrial or embedded protocols reachable from the Internet without a protocol-aware gateway.
- A public UDP or unauthenticated service whose response is much larger than its request, or that allocates state before the client proves its address.
- Predictable sequence numbers, session IDs or nonces.
- Devices shipped or deployed with default passwords, open SSH or telnet, or no update path.
- Server-to-server SSH private keys without passphrases or inventory, and authorised-keys files nobody monitors.
- NFS or SMB shares without client authentication.
- Domains without SPF, DKIM and an enforcing DMARC record.
- Mail delivery that accepts STARTTLS stripping for domains that publish MTA-STS.
- Detection rules that block automatically, or alert volumes nobody can triage.
- An IDS or antivirus product bought for compliance and never updated.
- Firewall rules that nobody can trace to a requirement, or whole-company flat networks.
- UPnP enabled on routers; WPS left on.
- Manually installed certificates with no renewal automation; no monitoring of certificate transparency logs.
- Code-signing keys issued by a public CA when a private, on-premises CA would avoid compelled issuance.
- IPsec or TLS configurations allowing 1024-bit Diffie-Hellman, export ciphers, or old protocol versions.
- Users expected to click through certificate warnings.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Perimeter, zero trust, or hybrid for each system | Per-service access proxy with user and device authentication, or a protocol-aware gateway for unsecurable networks | Tests that requests without valid user and device identity are refused regardless of source network |
| Service-to-service authentication | Mutual TLS or tokens issued per workload; no trust based on network location | Review that every internal call authenticates; tests with spoofed internal addresses |
| Exposure of public, unauthenticated endpoints | Stateless handshakes or cookies, response size no larger than request before authentication, rate limits | Load tests with spoofed and half-open requests; amplification ratio measured |
| Randomness for identifiers and protocol values | Cryptographically secure RNG for nonces, tokens, sequence numbers | Review of RNG usage; statistical sanity tests where cheap |
| Email domain authentication | SPF, DKIM signing, enforcing DMARC, MTA-STS | DNS record checks in CI; DMARC aggregate reports monitored |
| Certificate lifecycle | Automated issuance and renewal (ACME), CAA records, private CA for code signing | Alert on certificates near expiry; CT-log monitoring for unexpected issuance |
| SSH and secret sprawl | Short-lived SSH certificates or centrally managed keys with restricted commands | Inventory audit; alerts on new authorised keys |
| Detection and alerting | Signals logged centrally with UTC timestamps, NAT port mapping, DNS and egress logs; alerting tuned to base rates | Measured false-positive rate against expected event volume; replay of known incidents |
| Patching and inventory | Automated updates, network scanning to discover unmanaged devices | Reports of unpatched or unknown devices reviewed on a schedule |
| Network segmentation | Small segments per function with explicit allowed flows | Tests that disallowed flows are blocked; review of segment rules against requirements |
| Backups against ransomware | Offline or immutable backups separate from production credentials | Scheduled restore tests |

## Architecture: perimeter, re-perimeterisation, or zero trust

- The long-standing model: a trusted intranet behind firewalls. Defence and intelligence networks take it to the extreme with classified internal networks.
- Re-perimeterisation suits systems whose internals cannot be secured. Industrial control protocols (DNP3, Modbus) have no authentication or encryption; a substation may hold hundreds of devices on a performance-critical LAN with one external link. Put the protection on that link, with firewalls that understand those protocols. Vehicles do the same: the internal CAN bus is unprotectable, so secure the radio interfaces.
- Deperimeterisation (zero trust, Google's BeyondCorp): mobile and cloud make perimeters hard to define, and at scale some internal compromise is inevitable, so network location grants nothing. Each service sits behind an Internet-facing access proxy that authenticates and authorises the user and the device. It needs a device inventory, an access-control engine, sensitivity tiers, and accurate HR data tying people to devices and permitted services. Keep perimeter defences only for things like denial of service.
- Hybrids are common: light central controls plus departmental autonomy, because different groups (finance, research, teaching) have different needs.
- Many developers can leave much network security to their cloud provider, but configuration management then becomes the critical task.
- Current note: NIST published its zero trust architecture as SP 800-207 (2020); zero trust is now mainstream practice for new enterprise designs.

## Network basics an investigator needs

- IPv4 addresses are nearly exhausted; IPv6 adoption is growing. ARP maps Ethernet (MAC) addresses to IPv4 addresses; DHCP allocates addresses; NAT lets many devices share one public address with different ports (common at mobile operators and ISPs).
- To trace a misbehaving machine you need the logs mapping MAC to IP (and port, under NAT) at the right time. Expect several logs, wrong timestamps, and time-zone confusion. Log in UTC with synchronised clocks and keep port numbers.

## BGP and routing

- The Internet is a network of autonomous systems that exchange reachability using BGP, buying transit or peering at Internet exchanges. Decentralisation has made it resilient to disasters, but consolidation is increasing common-mode risk, and resilience trades off against efficiency.
- BGP has no built-in way to check that route announcements are valid. Incidents: a national censor's false route to a video site propagated worldwide and took it offline; a state telecom briefly hijacked a large share of address space; traffic to foreign government sites was routed through another country for months, apparently for intelligence; spammers and ad fraudsters hide in hijacked address space.
- The worst plausible attack is malware on thousands of routers announcing false routes. Per-peer route limits mean it would take many subverted routers.
- RPKI lets registries certify which AS may originate which prefix. It catches the fat-finger misconfigurations behind most outages but not a capable attacker who appends the legitimate origin to a malicious path. Its certificates add new failure modes (an expired registry certificate caused an outage). Peer-level agreements on what each AS will announce (Peerlock) offer local benefit and so may actually be deployed.
- Old routing tricks (from the 1st edition): IP source routing and ICMP redirects assume honest hosts and can divert traffic; block source routing and ignore unauthenticated redirects.
- Current note: route origin validation with RPKI is now widely deployed by large networks, and path validation (ASPA) is being standardised; publish RPKI records (ROAs) for your own prefixes.

## DNS

- DNS is massively distributed and rarely knocked out by denial of service, though a botnet attack on a DNS provider once took major sites offline for hours on one coast.
- Hijacking happens at several levels: state censorship, ISPs injecting ads, hacked ISP resolvers (pharming), and drive-by pharming where a web page's script reconfigures the home router's DNS. Change default router passwords even for LAN-only admin pages.
- DNSSEC signs records so resolvers can verify origin and integrity. Uptake is patchy: some large operators avoid it because crypto failures make them vanish, others because it lets competitors enumerate their subdomains (NSEC3 hashing mitigates this). Signed responses are large, so DNSSEC is abused as a DDoS amplifier.
- DNS over HTTPS (DoH) improves privacy from the ISP but blinds enterprise monitoring that relies on DNS to spot malware contacting command-and-control domains and to block categories of sites; it also shifts power toward browser vendors and complicates CDN routing. Many experts preferred DNS over TLS on its own port. Plan for DoH in enterprise monitoring (managed resolver policy on endpoints).
- Old spoofing (from the 1st edition): predictable TCP sequence numbers let an off-path attacker inject data while impersonating a trusted host; weak random number generators reopen this. Use cryptographic randomness for every protocol nonce, sequence number and identifier.

## Denial of service

- Flavours: stealing your address space or domains (which then get blacklisted), botnet floods (DDoS), and abuse of third-party services to reflect and amplify traffic.
- SYN flood: send many connection requests and never complete them, exhausting the server's half-open connection state. SYN cookies fix it by encoding the state in the server's own sequence number. General principle: in a protocol anyone can invoke, never let an unauthenticated party make an honest party do work or hold state.
- SYN reflection: spoof the victim's address; servers retransmit several replies per request, giving modest amplification.
- Other amplifiers: ICMP to broadcast addresses (smurfing, closed by disabling broadcast replies), then NTP, DNS and other UDP services where a small request produces a large reply. Source address validation by ISPs and harder spoofing in OS network stacks pushed amplification attacks onto rented servers, run by DDoS-for-hire services; arrests have been the most effective countermeasure.
- Brute-force floods now come from botnets, especially IoT devices with default passwords that cannot be patched. Mirai (2016) and its many variants recruited cameras and similar devices at Internet scale after its source code was published.
- Motives: mostly young gamers attacking rivals, plus extortion (for example of bookmakers) and political suppression. Mass protest can resemble DDoS; distinguishing activism from abuse is hard in law.
- Design rules: do not run open UDP services that answer unauthenticated requests with large replies; rate-limit responses; filter spoofed source addresses at your edge (BCP 38); front public services with DDoS-absorbing infrastructure.

## Email

- SMTP mail is neither encrypted nor authenticated by default. PGP never spread beyond specialists because of usability and network effects, and using it alone can attract attention: dissidents need anonymity, not just confidentiality.
- Against bulk interception: servers use STARTTLS opportunistically, which can be stripped by an active attacker; MTA-STS lets a domain require authenticated TLS for delivery (it largely displaced DANE, which depends on DNSSEC). Most personal mail now sits at a few big webmail providers protected by TLS with pinning and certificate transparency, but remains open to warranted access.
- Spam is partly legal but unwanted marketing (users press "report spam" because unsubscribing is tedious) and partly criminal botnet traffic with forged senders. Defences:
  - DKIM signs selected headers and body with a key published in the sender's DNS; caching seen signatures counters replay of mail signed by a big provider.
  - SPF lists the IP addresses allowed to send for a domain; it breaks forwarding, so mailing lists re-sign with ARC.
  - DMARC tells receivers what to do with mail that fails both checks.
  - Machine-learning filters use authentication results and user spam reports as ground truth.
- Criminal spam gangs now hijack address space via BGP, register thousands of domains, and send a few hundred messages from each before filters catch up.
- For any domain you own, publish SPF, DKIM and an enforcing DMARC policy, including domains that send no mail.

## Malware

- Terms: a Trojan does harm when an unsuspecting user runs it; a worm replicates across systems; a virus replicates by attaching to other code; a remote access Trojan (RAT) gives a remote party control; a rootkit runs as root and hides that control; potentially unwanted software does what the user does not want. Categories overlap and depend on context (stalkerware can be abuse, parental control, or a bail condition). Some antivirus products behave like malware.
- History and lessons:
  - Early Trojans in shared university systems created privileged accounts; the first worm (Xerox PARC, 1978) looked for idle processors.
  - Thompson's compiler Trojan ("trusting trust"): a compiler that inserts a backdoor into the login program and into future compilers leaves no trace in any source code. To trust a system fully you must trust its whole toolchain and hardware, not just its source.
  - The Christmas-tree mainframe worm (1987) invited users to run it and mailed itself to their contacts.
  - The Internet worm (1988) combined password guessing, trusted-host relationships and a buffer overflow; a bug in its reinfection check flooded the network. Sites that stayed connected recovered faster because they could get information and fixes.
  - Macro viruses then the Love Bug (2000) made the user the propagation mechanism; a firm that stripped executables at its gateway was still infected through staff webmail, and a shared full-company address book caused a mail meltdown.
  - Flash worms (Code Red, Slammer) infected all vulnerable hosts in minutes; Mirai revived the pattern for unpatchable IoT.
  - Spyware and adware arrived in the early 2000s, increasingly used in intimate partner abuse.
  - From 2004 to 2006 malware professionalised around underground markets. Criminals now prefer controlled exploit campaigns over noisy self-replicating worms. Botnets such as Storm used peer-to-peer control to remove the single command-and-control point; takedowns still continue years later (Necurs, 2020).
- Structure: a replication mechanism or dropper plus a payload. Payloads exfiltrate data, steal from bank accounts, encrypt data for ransom, attack third parties (as in the state compromise of a telecom operator to monitor transit traffic), mine cryptocurrency, or install a RAT or rootkit for later use.
- Lateral movement in a targeted intrusion takes weeks: map the network, find authentication and mail servers, and plant persistence. Common routes:
  - Sniffing cleartext credentials on the LAN; block with strong authentication and protocols such as Kerberos or SSH.
  - Shared file systems: NFS root filehandles never expire and cannot be revoked; Windows file-sharing flaws (EternalBlue) powered WannaCry and NotPetya. Authenticate clients and servers.
  - Thousands of unprotected SSH keys between servers form a trust web an intruder can walk.
  - Older LAN tricks (from the 2nd edition): spoofing a MAC and IP address, forged ARP or DHCP replies, and rogue WiFi access points that capture credentials. Switched networks with port security reduce but do not remove them.
- Lesson: how far an intruder spreads depends on how tightly you lock down internal trust. Do not trust the local network; require strong authentication between clients and servers everywhere.
- Current note: ransomware crews now steal data before encrypting it (double extortion) and target backups first. Keep offline or immutable backups and test restores.

## Antivirus and why it no longer suffices

- Scanners match indicators of compromise; malware answered with polymorphism (re-encrypting itself with varied decryptors, multiple packers, virtual-machine detection). Checksummers whitelist known executables; malware answered with stealth, hiding when it sees the checker run.
- Detection rates fell from nearly all circulating malware in the early 2000s to about a third by 2010; now expect to detect infection after the fact and clean up. Professional malware is tested against antivirus before release, and rootkit vendors ship counter-updates to removal tools.
- Competent attackers "live off the land", for example by adding their own key to an authorised-keys file, leaving no file to scan. Monitor configuration changes such as new SSH keys and new accounts.
- Organisational basics still hold: a central incident reporting point, control over what software is installed, and care with machines that are shared with home use and with files from outside.

## Defence in practice

- Three pillars from the 2nd edition remain: management that keeps systems patched and configured, filtering to stop known attacks, and intrusion detection to find what got through. At scale they need automation.
- A large shop typically runs: endpoint agents reporting to a cloud console; continuous vulnerability scanning; firewalls, URL-filtering web proxies and application proxies; a remote-access gateway; bring-your-own-device management; data leakage prevention; a threat-intelligence platform; log analysis for reconstructing when and how a compromise spread; and security orchestration and response. Integrate them, or staff end up copying indicator lists between tools by hand.
- Patch automatically, but that requires an accurate device inventory. Rigid registration bureaucracy drives people to work around it, so also scan the network to find what is really there. Critical systems often run on the least secure machines because nobody dares upgrade them; plan for that explicitly.
- Configuration management (from the 2nd edition): remove unnecessary services, change default passwords, assign someone to track unsafe vendor defaults, know your topology, hunt rogue access points, and consider frequent reinstallation of standard machines (overnight reimaging of student or call-centre machines makes unauthorised changes short-lived).
- Phishing is the main entry vector, including for intelligence agencies, which research sysadmins and craft convincing lures. Training cannot fix it because competent lures do not look suspicious and business processes require clicking links. Do not blame users; mitigate by opening attachments in cloud viewers, using less-targeted platforms, removing local admin rights, and stripping risky content at the mail filter.
- Skills (from the 1st edition): attack tools are packaged and reused by unskilled attackers, so attacks deskill while defence grows complex; standard defence products concentrate risk, because one defeat of a popular product reaches many targets. Most incidents exploit known vulnerabilities with public tools, so patching speed matters more than exotic defences.
- Current note: memory-safe languages and software supply-chain controls (SBOMs, signed builds, dependency pinning) now address classes of vulnerability and Thompson-style toolchain risk that network controls cannot.

## Filtering: firewalls, censorware and wiretaps

- A firewall filters traffic between networks. The same machinery powers national censorship and lawful interception, and features migrate between them; filters also log for investigation and, in finance, for regulatory review of staff communications.
- Packet filters check addresses and ports. They are fast, block spoofed source addresses and known-bad IPs (as national firewalls do in hardware), and become access rules in software-defined networks. They are beaten by fragment-overlap tricks and by fast-flux hosting that changes IP addresses many times an hour.
- Circuit gateways reassemble TCP sessions and can provide firewall-to-firewall VPNs and DNS filtering, but cannot judge application content.
- Application proxies understand protocols: mail filters, web proxies, macro and executable stripping. HTTPS, webmail and certificate pinning have moved this work to endpoints. Proxies also become bottlenecks. In BeyondCorp, proxies sit directly in front of each application.
- Egress filtering: stop spoofed packets leaving (now common at consumer ISPs, which forced reflection attackers onto rented servers), detect outbound spam, and run data leakage prevention. Because of HTTPS, DLP usually needs endpoint software.
- Architecture choices:
  - A simple filtering router satisfies auditors with little upkeep; a defence contractor might run a packet filter, a DMZ with proxies, and data diodes between classification levels.
  - Prefer more, smaller networks: separate departments and functions (students from payroll), sharing only a backbone and central logging. Small networks limit compromise and give local admins a stake.
  - Simple central filtering suits a heterogeneous estate; tight uniform configuration suits a fleet of identical machines.
  - Elaborate central controls breed back doors (unofficial modems, private email when official tools are unusable). Provide a guest network and something that works, and monitor the real configuration rather than trusting policy.
  - Applications tunnel over web ports to pass firewalls, then everything moves to web applications, eroding filtering. Code and data blur as scripting spreads, and staff attach unsecurable IoT devices.
  - Filtering always trades underblocking against overblocking; content filters also tend to block their own critics.
  - Incentives: a sysadmin responsible for a hundred people they know defends better than one member of a large anonymous team.
- Firewall realism (from the 1st edition): a firewall is only as good as its configuration and maintenance; a careful deployment surveyed needed services, wrote a policy, monitored for unexpected services and lab-tested before going live, then struggled with staff turnover and unmonitored side links. A health network's single national firewall failed because most traffic became international and most threats were insiders. Of a typical top-ten list of attacks, a firewall might stop about four, and none is stopped by encryption alone.

## Intrusion detection

- It is often cheaper to prevent some attacks and detect the rest. Network IDS look for machines contacting known-bad hosts or domains, forged source addresses, outbound spam and similar signs, then point an investigator at a machine.
- Types:
  - Threshold alarms (failed logins, unusual spend, abnormally long calls).
  - Misuse detection models attacker behaviour, either by explicit signatures (byte strings, known command-and-control addresses) or by many signals combined in a classifier, as in card fraud.
  - Anomaly detection looks for deviation without a model of the attacker; some large operators deliberately prefer simple rate-change detection over learned thresholds.
  - Borderline methods: Benford's law (leading digits of natural numbers are logarithmically distributed, so invented figures stand out) and honeypots (decoy records or emulated devices, now often real firmware in a VM, that reveal who attacks what and how).
- General limits:
  - Some intrusions are easy to catch (poll your own homepage for defacement), but detecting malicious programs in general is undecidable.
  - An IDS that blocks becomes an access-control mechanism and a denial-of-service lever. Keep detection as monitoring that draws attention to events.
  - False alarms dominate at scale: a 0.1% false-positive rate is unusable for a billion daily logins.
  - Machine-learning classifiers miss novel attacks, get gamed by adversaries, and absorb bias from training data.
- Network-specific problems:
  - The Internet is noisy; buggy software, stale DNS and wandering packets look hostile.
  - Base rates: with ten real attacks per million sessions and a 0.1% false-alarm rate, false alarms outnumber real ones a hundred to one, and tired analysts then miss genuine alerts.
  - Exfiltration leaves no incorrect state to detect, unlike theft from an account.
  - Signatures are version-specific and need constant updating; products bought for auditors are often left stale.
  - Encryption (HTTPS, DoH) blinds content inspection, pushing detection to endpoints, while slow scans (a packet or two per day to each of many hosts) need central counting by source, destination and port.
- Modern detection coordinates dozens of products; growth areas are SIEM, SOAR and security metrics.

## Cryptography at the boundary

- The periphery is hard to manage because device vendors do not care: IoT products lack remote management and user interfaces and seldom get updates, so authentication is haphazard. The centre (PKI) is frequently subverted by government demands.

### SSH

- Written after a password-sniffing incident to stop passwords crossing networks in clear. Each side has a key pair; Diffie-Hellman sets up a session key; signatures on the ephemeral keys stop middleperson attacks. Kerberos options exist, but then the Kerberos server can recover traffic.
- Weaknesses: interactive keystrokes go one per packet, so timing leaks what is typed; server-to-server private keys are usually stored unencrypted, so compromising one server compromises every server that trusts its key; IoT devices exposing SSH with default or weak passwords feed Mirai-style botnets (honeypots help track this).
- Inventory and rotate SSH keys, restrict what each key may do, and prefer short-lived SSH certificates from a central authority to scattered static authorised keys.

### WiFi

- WEP was broken by export-weakened ciphers and poor design; WPA2 (2004) uses AES. A key printed on a card in the router is good usable security: the owner chooses how open the network is by where the card goes.
- Many people run open networks for guests and neighbours; some countries ban open access points after terrorists used them.
- UPnP lets any internal device open holes in the router firewall (disable it where possible); push-button WPS enrolment has had attacks.
- Enterprise failure: a retailer's insecure store WiFi led to theft of tens of millions of card numbers and a large settlement with banks.
- Chip-level bugs (such as Kr00k) get patched in premium phones and laptops but rarely in routers, older Android phones, or IoT devices, which may never be patched.
- Current note: WPA3 (2018) adds SAE to resist offline guessing of the network password; prefer it where devices support it.

### Bluetooth

- Secure Simple Pairing uses elliptic-curve Diffie-Hellman against eavesdropping and a six-digit numeric comparison against middleperson attacks, but devices without screens or keyboards fall back to passkey entry or a "just works" mode with no middleperson protection, and signing is optional, giving about ten security combinations.
- Attacks include invalid-curve points accepted during pairing and reflecting a device's own challenge back to it. Unpatched chips stay vulnerable. Do not rely on Bluetooth pairing alone for high-value authentication.

### HomePlug

- Powerline networking offers a secure mode (enter the unique key printed on each device) and a "simple connect" mode that exchanges keys in clear just to avoid pairing with the neighbour's network. Vendors mostly ship simple connect or pre-paired kits, giving trust on first use; incompatible vendor variants mean little reliance can be placed on its key management. Lesson: when a cheap insecure mode exists, vendors will ship it as the default.

### VPNs and IPsec

- IPsec defines security associations (keys, algorithms and parameters per packet stream), with authentication-only or encrypting modes and IKE for key exchange. Disclosures suggest the old default 1024-bit Diffie-Hellman groups are insecure; configure strong groups.
- Firewall vendors sell branch-to-branch VPNs; remote workers join with client software; commercial VPNs help people circumvent national firewalls.
- Current note: WireGuard is a simpler, widely used alternative to IPsec for new VPN deployments.

### TLS (from the 2nd edition)

- TLS authenticates the server with a certificate, agrees keys, and protects both directions against eavesdropping and tampering. Early SSL had bugs and export ciphersuites capped keys at 40 bits; ephemeral Diffie-Hellman ciphersuites give forward secrecy; client certificates allow mutual authentication (for example clinicians logging in with smartcards). Implementations must be careful.
- Opportunistic TLS between mail servers stops passive eavesdropping but not middleperson attacks; stopping those needs authenticated keys, which brings in PKI.
- Current note: use TLS 1.3 (forward secrecy by default, legacy ciphersuites removed) and disable TLS 1.0 and 1.1.

## Certificate authorities and PKI

- The dream of a certificate on every device created a CA gold rush; then governments pushed their own roots into browsers to enable interception of popular webmail. A browser silently restored a removed root belonging to a state body, showing how hard root governance is.
- DigiNotar was hacked to issue certificates for a webmail provider, used to monitor hundreds of thousands of users in one country; browsers removed its roots, disrupting the government services of another country that depended on it. Comodo had earlier been compromised. Root stores have since put more pressure on CAs and their auditors.
- Open versus closed PKI: an open PKI serves any application; a closed one serves yours alone. For services likely to be targeted by governments, and for code-signing keys of software on millions of machines, run a private CA on your own premises so you learn of any compulsion.
- Intrinsic limits:
  - Naming is hard, and the more applications rely on a certificate, the shorter its useful life. Bind keys directly to authorisations ("this key may administer this host") instead of chaining through personal names.
  - One key or many: separate credentials protect people; do not use a key that can remortgage a house to buy a sandwich, especially as equipment can be made to display one thing and sign another.
  - X.509 began as an electronic phone book assuming unique global names.
  - Root stores hold hundreds of roots; some cannot be removed, only distrusted. A government with a root in one platform's store but not another's had to use different interception methods per platform.
  - Out-of-date or mismatched certificates (often from marketing contractors) trained users to click through warnings; browsers now make that harder.
  - CAs validate control of a domain by email or a web challenge, not legal identity; extended validation helps a little, and the browser indicator was dropped because nobody noticed it. CA practice statements disclaim liability.
  - Revocation: downloading CRLs needs online access and caused delays; OCSP is lighter but still online.
- Economics: SSL beat the heavier SET protocol by being easier for developers and pushing costs onto users; much CA engineering since has been catching up.
- Lifetimes keep shrinking (to 398 days in 2020), forcing automation and widening the gap with industrial and IoT systems that need long-lived certificates.
- Let's Encrypt made certificates free and automated (ACME, RFC 8555), sharply cutting plaintext web traffic; it has transparency logging and no manual override, but its scale means one bug forced replacement of millions of certificates. Automate issuance and renewal, and be able to replace every certificate quickly.
- Certificate transparency publishes logs of all issued certificates so domain owners can spot misissuance; it exposed a major CA issuing unauthorised certificates and became mandatory for all CAs in 2018. Monitor CT logs for your domains and publish CAA records.
- Current note: browsers are moving to shorter maximum certificate lifetimes still (CA/Browser Forum votes in 2025 set a path down to 47 days by 2029), and OCSP is being phased out in favour of short-lived certificates and CRLs; design for fully automated rotation.

## Topology

- Topology is part of the security architecture: utility islands behind specialised firewalls and VPNs to a control centre; cloud data centres where provider and tenant certificate hierarchies decide which workloads may talk, behind DDoS-absorbing front ends; classified networks with large trusted LANs.
- Social graphs follow power laws: hubs make them robust to random failure and easy to navigate but fragile to targeted removal of hubs. The same maths explains why dissidents organise in cells and why traffic analysis of a few well-connected organisers exposes many members. Apply it both to protect critical hubs in your own infrastructure and to understand what metadata reveals.

## Summary lessons

- No magic solution exists; each advance moves the problem (cloud shifts network security to the provider but makes configuration management critical).
- Attacks mix opportunistic exploitation of vendor bugs with social engineering, supported by a criminal ecosystem worth studying.
- The field has moved from finding protocol attacks, to economics and liability, to measurement, automation and integration of threat intelligence.

## Related

- `../../Fundamentals/Opponents/opponents.md` — the criminals, states and botnet markets behind these attacks.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — phishing, warning fatigue, and why blaming users fails.
- `../../Fundamentals/Protocols/protocols.md` — protocol failures underlying TLS, SSH and pairing attacks.
- `../../Fundamentals/Cryptography/cryptography.md` — the primitives behind TLS, IPsec and DNSSEC.
- `../../Fundamentals/AccessControl/accessControl.md` — memory-safety bugs and the OS controls malware defeats.
- `../../Fundamentals/DistributedSystems/distributedSystems.md` — naming, Kerberos, and PKI limits.
- `../../Fundamentals/Economics/economics.md` — incentives behind CA failures, unpatched IoT and DDoS markets.
- `../../InDepth/MultilevelSecurity/multilevelSecurity.md` — data diodes and classified network boundaries.
- `../../InDepth/AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — Tor, Signal and cryptocurrency used in ransomware.
- `../../InDepth/Phones/phones.md` — what changes on mobile networks.
- `../../InDepth/ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — state use of network attacks.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — censorship, wiretapping and compelled CAs.
- `../../PoliticsAndManagement/SecureSystemsDevelopment/secureSystemsDevelopment.md` — patching and vulnerability management in the lifecycle.
