---
name: security-electronic-and-information-warfare
description: "Electronic warfare and its lessons for software security: signals intelligence and traffic analysis, attacks on communications, jam-resistant and low-probability-of-intercept radio (frequency hopping, DSSS, burst), GNSS jamming and spoofing, radar jamming and deception, identify-friend-or-foe, IED countermeasures, directed energy and EMP, and information warfare against control systems, internet infrastructure and elections, based on Chapter 23 (Electronic and Information Warfare) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing for availability under deliberate interference, relying on GPS or radio links, securing industrial control or SCADA protocols, building detectors that an adversary can flood with false alarms, analysing traffic or metadata, or threat-modelling nation-state and disinformation campaigns, or when the user mentions jamming, spoofing, GPS, GNSS, Modbus, DNP3, SCADA, Stuxnet, BGP hijack, cyberwar, hybrid warfare or fake news."
---

# Electronic and Information Warfare

Electronic warfare is the oldest arena where capable, motivated opponents co-evolved attacks and defences for decades, and its priorities run in the opposite order to classic computer security: first deny service, then deceive, and only then exploit information. Treat it as a teacher for any system whose adversary wants to blind, confuse, or overload it rather than read its secrets. Design for availability under deliberate interference, assume deception aimed at both machines and people, and remember that the most damaging recent "information operations" have been propaganda and polarisation rather than technical sabotage.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Design for availability under deliberate interference first**, with degraded modes and capacity sized for the fraction that survives an attack, not the nominal total.
- **Cross-check location and time from GNSS against other sensors and plausibility rules** before any security, billing, or evidence decision relies on them.
- **Compartment keys so one captured device or client** can affect only its own segment, never deny service to the whole network.
- **Put an authenticating gateway between industrial field protocols and any IP network**, re-perimeterising where crypto cannot be retrofitted into the devices themselves.
- **Tune detectors and triage for an attacker who floods false alarms**, and weigh false-alarm against missed-alarm rates whenever you fuse several signals.
- **Never tell an attacker whether a guess or attack is working**: answer repeated failures blandly and uniformly.
- **Protect the supply and custody of keys and equipment** as hard as the algorithms, and treat metadata as being as sensitive as content.
- **Measure the harm you care about rather than attacks blocked**, because closing one channel usually moves the attacker to the next.

### Red flags

- A safety or billing decision depends on an unauthenticated GPS or radio input with no plausibility check.
- An industrial protocol (Modbus, DNP3, legacy fieldbus) is reachable from an IP network without an authenticating gateway.
- One compromised client key lets an attacker deny service to every client.
- A detector whose alerts an attacker can trigger cheaply, with no plan for alert fatigue.
- Error responses that tell an attacker exactly which guesses failed and why, allowing unlimited retries.
- Metadata and traffic logs kept indefinitely, or treated as less sensitive than content.
- Capacity plans that assume the whole network survives, with no degraded mode.
- Treating election or civic-platform security as only the tally, ignoring registration, finance, disinformation, and result communication.
- Counting blocked attacks as success while harm stays flat, because attackers moved channel.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Trust in location and time sources | Cross-check GNSS with other sensors or network time; reject implausible jumps | Tests feed spoofed jumps and jamming gaps; review finds no security decision on raw GNSS |
| OT and control-system perimeter | Authenticating gateways between field networks and IT; no direct IP exposure of actuators | Scans show no exposed industrial ports; tests confirm unauthenticated commands are dropped |
| Key compartmentation | Per-device or per-circuit keys so one capture affects one segment | Review traces the blast radius of each key; test that revoking one key leaves others working |
| Graceful degradation under flooding | Rate limits, priority classes, degraded modes sized for the surviving fraction | Load tests with partial infrastructure loss and junk traffic |
| Detector tuning and alert handling | Thresholds, deduplication, and triage that hold under deliberate false-alarm floods | Tests inject bulk false positives and measure analyst queue and missed true alarms |
| Feedback to suspected attackers | Uniform or non-committal responses after repeated failures | Tests confirm responses do not reveal which part of a guess was wrong |
| Metadata retention | Minimise and expire traffic and contact logs | Review of log schemas and retention jobs |

## Basics and vocabulary

- Order the goals as the field does: denial of service (jamming, mimicry, physical destruction), deception (of automated systems or of people), exploitation (anything operationally useful gleaned from the enemy's use of electronics, not just eavesdropping).
- Doctrine splits the field into three: electronic attack (jamming, high-power microwave), electronic protection (keeping your radar and communications working under attack, from anti-jam design to destroying the jammer), and electronic support (the intelligence and threat recognition that lets you attack and protect).
- Treat communications security (cryptography) as one small part of electronic protection, just as encryption is one small part of protecting a civilian system.
- Sigint divides into Comint (enemy communications, both content and who talks to whom) and Elint (recognising radars and other non-communicating emitters).
- Make deception explicit in threat models: who or what is to be deceived, about what, for how long, and which human weaknesses (pride, greed, laziness) it exploits. Deception is cheap and increasingly relevant to commercial systems.
- Distinguish soft kill (jamming, neutralising) from hard kill (destroying). Real attacks coordinate both.

## Communications systems

- Classify links by their threat profile:
  - Fixed strategic links: cipher compromise (more often through sabotaged equipment, subverted staff, or stolen keys than cryptanalysis), inserted deceptive messages, traffic analysis (countered with constant-rate encrypted links), and disruption of cables, relays, or shared capacity.
  - Covert agents: add location security; frustrate traffic analysis and direction finding.
  - Tactical links: jamming and deceptive messages matter as much as direction finding. Spliced or synthesised voice commands were already used in air combat in the 1980s; deepfake voice raises this risk, so require authenticity, not just confidentiality.
  - Control and telemetry (for example aircraft to missile): protect against jamming and modification; start in low-probability-of-intercept mode and raise power only when jammed.
- Expect protection requirements to interact: content secrecy, authenticity, resistance to traffic analysis and direction finding, and anti-jam often pull against each other. Hiding in a band the opponent already jams forces them to choose between their jamming and their direction finding.
- Remember the attacker's combined doctrine: destroy part of the network, jam or deceive another part, and let the defender overload the remainder by rerouting everything onto it. Plan capacity for the surviving fraction, not the nominal total.

## Signals intelligence techniques

- Mapping the target network is the expensive, critical step; extracting the interesting material from vast traffic is the core skill.
- RF fingerprinting identifies individual transmitters from turn-on transients, frequency drift, and amplifier harmonics, the descendant of recognising a Morse operator by his "fist". Device fingerprinting of software and browsers is the same idea.
- Direction finding moved from triangulation over minutes to time-difference-of-arrival that can locate a transmitter in about a second.
- Traffic analysis often beats content analysis: message volume spikes before an attack. The snowball search (contacts of contacts, pruning high-fan-in nodes such as banks and doctors, intersecting with watchlists) builds a first map of a network; community detection algorithms refine it.
- Expect real data to be messy: shared and multiple numbers, prepaid SIMs, hacked PBXs, encrypted messengers, short ISP log retention. Anonymity requires discipline most criminals lack; a SIM bought in the same batch as one used in an earlier operation exposed a terrorist planner.
- Bulk collection systems work like a search engine over passing traffic: aggressive data reduction, content kept for days, metadata kept far longer. Since most traffic became encrypted, collection has shifted toward endpoints.
- Software transfer: treat metadata (who, when, how much) as sensitive as content; minimise and expire logs; assume an observer can build your users' social graph from it.

## Attacks on communications

- Pure cryptanalysis is rare. Most real breaks came from the supply and custody of equipment or keys: stolen code books, reused one-time pads (Venona), a covertly owned cipher vendor (Crypto AG), stolen SIM personalisation files, recruited insiders selling key material, and deliberately weakened standards. Protect the key supply chain and vendor integrity at least as hard as the algorithm.
- Operational errors made many cryptanalytic successes possible (Enigma). Audit procedures, not just primitives.
- Content access is often not the goal. Tactical attackers locate and destroy nodes or jam them; jamming can include impersonating controllers, which produced an arms race in authentication.
- Intelligence wants to keep listening; operations want to deny the channel. Jamming only what you cannot read tells the enemy what you can read. Competent encryption by the opponent removes that tension and pushes the attacker toward direction finding and physical attack.
- Jamming is expensive and makes the jammer a target; it pays where physical attack is hard, such as satellite uplinks that a modest hidden transmitter can jam.
- Governments keep separate networks because DDoS against shared civilian infrastructure is a credible wartime threat.

## Protection techniques

- Encryption covers confidentiality and authenticity; link-layer encryption with constant-rate padding also defeats traffic analysis but is hard over radio, and capture of one node can endanger the network.
- Against direction finding, jamming, and destruction you need other tools: redundant dedicated cables or fibre (best where feasible; cabled networks survive heavy bombardment), highly directional links (lasers, narrow-beam microwave), and spread-spectrum radio.
- Frequency hopping: hop pseudorandomly over a band. Resists jammers who lack the sequence; slow hoppers fall to follower jamming. Process gain is the ratio of spread bandwidth to data bandwidth, and jamming margin is roughly that gain less losses; the best attack on a hopper you cannot follow is partial-band jamming. Hoppers are cheap and jam-resistant but easy to detect with a sweep receiver. Combat radios hop tens to hundreds of times a second; fast hoppers (thousands per second, faster than the bit rate) outrun large jammers. Bluetooth uses hopping for interference robustness.
- DSSS: multiply data by a fast pseudorandom chip sequence (usually from a stream cipher). Same theoretical anti-jam margin as hopping, but the signal can be buried below the noise floor, so it is harder to intercept and much harder to locate; roughly twice as power-efficient as hopping but more complex, with synchronisation critical. Relying on someone else's time source (GPS) exposes you to synchronisation attacks. Commercial descendants include CDMA and GPS ranging.
- Burst (time-hop): compress and transmit in short bursts at unpredictable times; low duty cycles evade sweep receivers. Meteor-burst links exploit brief ionisation trails for low-rate, high-latency, cheap, long-range messaging.
- Combine techniques and plan for capture: a captured radio's keys must not let the enemy jam the whole network. Link 16 shares the hop code network-wide but limits spreading codes per circuit, so one compromise jams one sub-band, not all of it. Narrow satellite beams let users operate close to the enemy undetected. Remote handsets separate the operator from the emitter that draws fire. Interference cancellation (jam your own band with a waveform your radios can subtract) forces the enemy to spread power.
- Software transfer: design compartmented keys so one compromised client cannot deny service to everyone; separate the operator from the observable emitter; degrade gracefully rather than fail.

## Civil and military interaction, and GNSS

- Military operations now ride on civilian infrastructure, and civil systems depend on military-origin ones. GPS selective availability had to be switched off in wartime for lack of military receivers, was later abandoned, and GPS now underpins navigation, ride-hailing, finance timing, and more.
- GPS jammers are cheap and widely used to defeat road tolling, fleet tracking, and offender tags, and by car thieves. Some states jam GNSS along borders.
- Spoofing includes meaconing, a wormhole that rebroadcasts signals from one place to another. Detect spoofing with differential GNSS against a reference receiver, and with multi-reading (synthetic-aperture) receivers that also reduce multipath errors.
- Do not use an unauthenticated GNSS fix as evidence or as a security control for location-based access, tolling, geofencing, or tamper detection. Cross-check with other sensors and plausibility rules.
- Current note: Galileo now offers navigation message authentication (OSNMA), which makes spoofing harder for receivers that use it; it does not stop jamming.

## Surveillance and target acquisition

- Radar types trade off: low frequency and low pulse rate for search, high for tracking. Range gates and velocity (Doppler) gates restrict attention to plausible targets; Doppler separates movers from ground clutter. Car adaptive cruise control is a gated radar and will ignore a car that cuts in very close.
- Passive countermeasures: chaff (defeated by Doppler, since chaff stops almost at once), decoys and repeaters, flares against infrared seekers, and stealth, which shrinks detection range and forces the defender to buy many more radars.
- Active countermeasures: barrage noise jamming (blanked using guard-band receivers), anti-radiation missiles (countered by decoy emitters, blinking transmitters, and passive radar that uses broadcast signals).
- Deception jamming is the large middle ground. Inverse-gain jamming exploits antenna sidelobes so the target seems to be everywhere. Repeaters with digital RF memory replay manipulated copies. Range-gate and velocity-gate pull-off capture the tracker with strong fake returns and drag it away.
- The measure/counter-measure ladder is instructive: burn-through; random pulse jitter (forces the jammer to follow, so fakes can only appear farther away); leading-edge trackers; overpowering automatic gain control; cover pulses. Real targets fluctuate and accelerate realistically, while simple repeaters are too steady, so signal processing looks for implausibly clean signals. Designers can be too clever: a manoeuvre the designers had not anticipated broke radar lock.
- Advanced radars: pulse compression (resists transponders, vulnerable to repeaters), pulsed Doppler (good against low fliers, with range and velocity ambiguities and blind zones), monopulse (computes angle from every pulse; hard to jam, so defenders use towed decoys), passive coherent location using broadcast transmitters (hard to find and attack, effective against some stealth). Cognitive radar adapts waveform and model of the environment continuously, which turns sensing into an adversarial learning game.
- Multisensor fusion is harder than it looks: OR-ing two detectors raises false alarms, AND-ing them makes them easier to jam or slip past. The same trade-off applies to fusing fraud signals or intrusion alerts.
- A platform's own jammer deafens its own warning receivers, so it pauses briefly at random times to listen. Doctrine has moved from "most watts wins" toward subtle deception the enemy does not notice.

## Identify friend or foe

- IFF goes back to shibboleths and pre-arranged manoeuvres; early beacons let the enemy trigger them to find your aircraft. Static codes of the day are trivially spoofed, which drove cryptographic challenge-response.
- The NATO Mark XII used short responses to protect radar accuracy, many challenges per interrogation, and a directional challenge with an omnidirectional receiver to make reflection and relay attacks harder. Newer modes use spread-spectrum waveforms.
- Friendly fire rose to a quarter of casualties in the first Gulf War, concentrated at joints between services and nations. The obstacles were economics, procurement politics, doctrine, and refusal to share unit positions, not cryptography; a multi-billion-dollar interoperable radio programme delivered nothing usable.
- Software transfer: authentication across organisations fails at the interfaces and in governance far more often than in the protocol. Budget for interoperability, shared identifiers, and agreed doctrine before buying technology; big-bang integration programmes are high risk.

## Improvised explosive devices

- Mass-produced jammers cut radio-triggered IEDs from most to a small fraction, but bombers switched to command wires, pressure plates, passive infrared, and suicide bombers, so casualties did not fall. The chaotic RF environment (tens of thousands of frequencies, non-interoperable databases) delayed results until specialists coordinated jamming.
- What worked was a mix: armour and autonomy after the blast, and disrupting bomb-making networks before it, which needs long-term human intelligence.
- Lesson: blocking one attack channel displaces the attacker to the next. Measure the outcome you care about (harm), not the metric you control (blocked attempts).

## Directed energy weapons and EMP

- A high-altitude nuclear burst could induce damaging currents across a continent; a large solar storm would do similar damage and is expected every generation or two. Critical systems are shielded, data centres dispersed, utilities protect transformers.
- Non-nuclear EMP and high-power microwave weapons exist but have short lethal radius and limited battlefield use; already-hardened military command systems should survive. A truck-mounted device could still wreck unprotected everyday electronics in a city district.
- EMP's main strategic value is coercion by states with crude nuclear capability; the more electronics-dependent society loses most.
- Software transfer: geographic dispersion and tested restoration from offline backups are the realistic mitigations for correlated physical failure.

## Information warfare

- Definitions range from "old intelligence work rebranded" through "hacking between states" to the broad view: any operation that targets or exploits information media for advantage, including propaganda; Waltz framed the aim as information superiority. Events since 2010 vindicate the broad view.
- The 2007 DDoS on Estonia came from deniable patriotic botnet herders; NATO's response included the Tallinn Manual. Under the law of armed conflict, cyber attacks that injure people or damage property must target combatants, be discriminate, and avoid protected sites; ruses are allowed, treachery is not; espionage and privacy violations between states are not prohibited. Later Russian operations in Ukraine took down power distribution, and NotPetya caused large collateral damage to multinationals.

### Attacks on control systems

- The grid is the cyber equivalent of a strategic target: when power fails, nearly everything else stops, as long urban outages showed.
- Industrial protocols such as Modbus and DNP3 grew up on private networks without authentication. Moving them onto IP meant anyone reaching a sensor's address could read it and anyone reaching an actuator could operate it. A disgruntled contractor's insider attack on a sewage system started serious research.
- Regulation can backfire: requiring security only for plants with black-start capability led some operators to scrap their black-start generators, because security cost could not be passed into regulated prices.
- Retrofitting crypto into substations is very hard: three vendors must interoperate, equipment lasts decades, some traffic has millisecond latency budgets, and anyone with physical access can cause damage anyway. The practical answer was to re-perimeterise: secure the link from substation to control centre with specialist gateways, as you secure the asset with a fence.
- Indirect threats: mass smart-meter rollouts can create a remotely commandable off switch in every home if authentication is weak.
- Internet-wide scanners and search engines for devices find tens of thousands of exposed control systems; realistic honeypots attract and reveal scanning actors. Sustained competent interest comes mainly from states, not criminals.
- Stuxnet showed state-built malware physically damaging industrial plant; later state operations targeted grids and water treatment, and retaliation has crossed into physical effects.
- Current note: Ransomware against operators (Colonial Pipeline, 2021) and state campaigns against water and power utilities have since made OT security a mainstream regulatory topic (for example the EU NIS2 Directive).

### Attacks on other infrastructure

- After Stuxnet, prices for exploitable vulnerabilities soared and grey markets connected researchers to cyber-arms vendors.
- BGP is fragile: a country trying to block a video site domestically caused a global outage, and a large carrier briefly hijacked a sizable share of address space. Tearing up routing is feasible; the main restraint is that most capable attackers depend on the same global services. States that wall off their networks (China, and Russia's attempts) gain freedom to attack.

### Attacks on elections and political stability

- From about 2011 the emphasis shifted from infrastructure to politics: social media fuelled the Arab Spring, then authoritarian states bought surveillance tools, and Russia mixed covert soldiers, cyber attacks, propaganda, and fake election results in Ukraine, then funded far-right movements and interfered in the 2016 UK referendum and US election.
- Propaganda reuses e-war tactics: floods of fake news act as jamming that destroys trust in reliable media; parallel conspiracy theories act as chaff; distraction stories act as decoys; stealing an opponent's signature issue resembles IFF deception; deplatforming or defunding resembles anti-radiation missiles.
- Election security is not only vote tallying. Attackers act before the vote (franchise rules, finance limits, illegal funding, targeted disinformation) and after it (undermining confidence). Like an alarm, an election can be defeated by destroying belief in it; access to registration systems was held in reserve to cast doubt on an unwanted result.

### Doctrine and lessons

- The name changed from information warfare to information operations to cyberspace operations; nobody owned the problem of foreign actors impersonating domestic activist groups online.
- Attribution turned out to be possible. "Casualty-free victory by hacking the grid" is a myth: outages are often transient, developed countries are more exposed, and attacks that hurt civilians invite war-crimes framing.
- Lessons that transfer from e-war to information protection (from the 1st and 2nd editions):
  - Joint operations across services, and especially with intelligence agencies, are far harder than they look; incompatible radios once forced a commander to call in air support from a pay phone. Plan cross-team incident response before you need it.
  - Guard-band receivers detect jamming; bait addresses (honeytokens, spam traps) do the same for spam and intrusion.
  - Polymorphic malware against signature scanners mirrors diverse radar waveforms against digital RF memory.
  - False alarm and missed alarm rates dominate. The ability to trigger many false alarms is always worth something, because operator performance degrades once false alarms pass roughly 15%. Filters can usually be cheated.
  - Software cost and speed of tool development set the economics of both attack and defence.
  - Do not tell a jammer whether it is succeeding. Respond to a repeated bad credit card number differently from the first, for example with a bland "out of stock" message, rather than an oracle that invites further guesses.
  - Defences interact: chaff fired against a missile can blind your own guns; attackers exploit defensive side effects, for example forged abuse that makes victims the target of retaliation.
  - Soft kill is cheap, reusable, and politically milder, but damage assessment is hard and it may just divert the weapon to another target.
- Differences between e-war and i-war (from the 2nd edition): cyberspace resembles guerrilla terrain, where vast numbers of insecure civilian hosts are the forests and mountains (DDoS botnets have no e-war analogue); complexity favours small actors with simple coherent systems; freely available attack scripts have no physical-world equivalent; and low-level harassers stay deliberately below the threshold that would trigger a drastic state response.

## Research directions

- Adversarial machine learning in weapons: can an evader approximate a seeker's neural network and beat it; can camouflage be made expensive to learn; can keyed models make adversarial samples non-transferable.
- Large collections of attack data (spam, phish, botnet command traffic, underground forums) and better honeypots for embedded systems support measurement-driven defence.

## Related

- `../SideChannels/sideChannels.md` — emission security and Tempest grew from the same signals tradition.
- `../NetworkAttackAndDefence/networkAttackAndDefence.md` — BGP, DDoS, botnets, and intrusion detection.
- `../Phones/phones.md` — prepaid phones, mobile interception, and 5G supply-chain politics.
- `../MonitoringAndMetering/monitoringAndMetering.md` — smart meters, tachographs, and GNSS-based tolling and tags.
- `../NuclearCommandAndControl/nuclearCommandAndControl.md` — command authentication under adversarial conditions.
- `../NewDirections/newDirections.md` — self-driving cars, adversarial machine learning, and elections.
- `../../Fundamentals/Opponents/opponents.md` — state actors, Stuxnet, and Russian and Chinese operations.
- `../../Fundamentals/Protocols/protocols.md` — IFF and challenge-response protocol failures.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — traffic analysis, bulk collection, and the policy fights around them.
