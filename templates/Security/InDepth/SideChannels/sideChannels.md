---
name: security-side-channels
description: "How information leaks through channels nobody designed for communication, and what to do about it: emission security (Tempest, red/black separation, zoning, Soft Tempest, malware-driven RF exfiltration, Nonstop), bugs and technical surveillance countermeasures, covert channels, timing and cache attacks, power and electromagnetic analysis, glitching and fault attacks, Rowhammer and undervolting, Meltdown, Spectre and enclave side channels, acoustic, optical, thermal and sensor side channels on phones, and social side channels in de-identified data, based on Chapter 19 (Side Channels) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when writing or reviewing cryptographic code, comparing secrets, running crypto or tenants on shared CPUs or in enclaves, designing smartcard, IoT or firmware update keys, granting mobile apps sensor access, building data-exfiltration controls, releasing de-identified datasets, or when the user mentions constant time, timing attack, cache attack, DPA, power analysis, fault injection, glitching, Rowhammer, Spectre, Meltdown, SGX, Tempest, covert channel, keystroke inference, or air gap."
---

# Side Channels

A side channel leaks information accidentally through a medium not meant for communication (radio emissions, power draw, timing, cache state, sound, light, motion, social context); a covert channel is the same leak used on purpose. Several side channels have cost billions: Cold War shielding against emanations that mostly nobody exploited, power analysis that delayed smartcard banking for years, and speculative-execution attacks forcing a redesign of high-performance CPUs. Engineers have both underestimated some channels and overspent on others. Decide which channels matter for your threat model, design so secret-dependent behaviour is not observable where an attacker can measure it, and design so one leaked key does not compromise a fleet.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **List which side channels your threat model covers**, such as remote timing, co-tenant cache, local power or electromagnetic, sensors and emissions, and spend on mitigation in proportion.
- **Use maintained constant-time crypto libraries**, blind private-key operations, compare secrets in constant time, and return the same error and timing for every decryption or authentication failure.
- **Sign firmware and commands with a private key kept off the devices** and give each device its own keys, so one extracted key never compromises the fleet.
- **Avoid using any key twice in an observable way**, deriving per-session keys from a counter so power or electromagnetic traces cannot accumulate against one secret.
- **Keep keys off CPUs shared with untrusted code**, using HSMs, key services or isolated cores, and keep microcode, kernels and hypervisors patched; never assume enclaves are leak-proof.
- **Write embedded crypto to survive faults**: decrement retry counters before checking, verify results before releasing them, and have a hardware lab test glitches.
- **Protect keys by keeping them out of reach of compromised code**, since some covert channel will always leak a small secret, and grant apps only the sensors they need.
- **Treat de-identified datasets, logs and analytics exports as personal data**, checking what joins, timings and absences reveal before release.

### Red flags

- Secret-dependent branches, table lookups, early-exit comparisons or variable-time arithmetic in crypto or authentication code.
- String equality used to compare MACs, tokens, password hashes or API keys.
- Distinct errors or timings for bad padding, bad MAC, unknown user and wrong password.
- RSA or ECDSA signing without blinding, deterministic or properly random nonces, and verification of the result before release.
- A single symmetric key shared by every device to authenticate firmware or commands.
- Crypto keys processed on CPUs shared with untrusted tenants or code, without considering cache and speculation leaks.
- Enclave or trusted-execution designs that assume the host cannot observe timing, cache or page-access patterns.
- Mobile apps requesting motion sensors, microphone or camera without need, or sensitive input fields in apps that do not consider sensor inference.
- Status LEDs, debug ports or radios driven directly by sensitive data lines in hardware designs.
- Air-gap claims with no consideration of malware-driven acoustic, optical or RF exfiltration.
- De-identified datasets released on the assumption that removing names removes risk.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Which side channels are in the threat model (remote timing, co-tenant cache, local power or EM, sensors, emissions) | Mitigations proportionate to the channels in scope | Threat model review lists channels in and out of scope with reasons |
| Cryptographic implementation | Maintained constant-time libraries, blinding, constant-time comparisons, uniform errors | Statistical timing tests (dudect-style) and code review for secret-dependent control flow and memory access |
| Key placement on shared hardware | Keys in HSM, KMS or dedicated hardware rather than shared CPUs; isolated cores for key handling where needed | Review of co-tenancy and patch level for microcode, kernel and hypervisor |
| Device fleet key design | Per-device keys, asymmetric signatures for updates, counters for session keys | Test that extracting one device's secrets does not let an attacker sign updates or impersonate others |
| Fault resistance for embedded crypto | Verify results before output, decrement counters before checks, redundant computation | Glitch and laser fault-injection testing by a hardware lab |
| Sensor and permission policy for apps | Least sensor access; secure input for PINs and passwords | Review of permissions; tests of input under background sensor access |
| Data releases | Treat de-identified data as personal; aggregation and access controls | Re-identification review including timing and absence inferences |

## The landscape

- Electromagnetic emanations, conducted or radiated, exploitable locally and sometimes at range (Tempest).
- Leaks between tasks on one device or tightly coupled devices through power, timing and contention for shared resources (power analysis, cache and timing attacks).
- Microarchitectural leaks through speculative execution (Meltdown, Spectre and successors).
- Shared physical environment: a phone sensing keystrokes on a nearby keyboard or its own screen through microphones, motion sensors or camera; a laser injecting voice commands into a smart speaker through a window. None has yet scaled into major losses, but they multiply.
- Shared social context: re-identifying people in supposedly anonymous data from communications patterns, location or holiday dates.

## Emission security

- Emission security (Emsec) prevents attacks using compromising emanations. Militaries worry most; it has also hit voting machines (a group read votes from a distance) and ATMs (though such attacks do not scale).
- It is closely related to electromagnetic compatibility and radio interference (accidental disruption) and to electromagnetic pulse weapons (deliberate disruption). More wireless devices and sensors make all of these worse.

### History

- Telephone pioneers learned to twist wire pairs against crosstalk; in the First World War, earth-return field telephones leaked to enemy listening posts hundreds of yards away, and earth return was banned near the front.
- Around the Second World War, a one-time tape mixer leaked plaintext into its ciphertext. Through the 1950s the US and UK fought emanations from their own cipher machines; the UK recovered plaintext from a foreign embassy's cipher traffic in 1960. NATO set classified standards, the US and UK gave allies partial advice so they could keep spying on them, and the Soviets exploited everyone. Public awareness came with the 1985 demonstration of reconstructing a monitor image at a distance with a modified TV set.

### Technical surveillance and countermeasures

- The commonest electromagnetic attacks are planted bugs and, now, malware on the target's own device. Most secrets start as speech or keystrokes; capture them there and later encryption is irrelevant.
- Bugs range from cheap battery radio microphones (days to weeks of life) through mains- or line-powered devices disguised as adaptors or cable connectors, often using mobile-phone technology, to exotic passive devices: a carved seal given to a US ambassador contained a cavity resonator that relayed speech when illuminated by microwaves from outside. Bugged typewriters in an embassy stored and burst-transmitted keystrokes. Laser microphones read speech from window vibration.
- The bulk of surveillance worldwide may now be creepware installed on phones by skilled attackers, controlling family members or employers.
- Countermeasures: spectrum sweeps for unexplained signals (defeated by bugs that look like ordinary mobile phones, which organizations can no longer ban), nonlinear junction detectors (useless if the bug sits inside legitimate electronics, and some bugs are designed not to re-radiate), breaking line of sight against laser microphones, traffic analysis to spot Wi-Fi cameras, and shielded, swept rooms (SCIFs) for top secret work.
- Shielded buildings are hard: an embassy was abandoned after its structure was found full of microphones, and a counterintelligence agency rebuilt part of a new headquarters after a contractor's employee was found to have terrorist links. Officials' hacked phones carried conversations out of unshielded secure rooms.
- The Internet of Things becomes the Internet of Targets: devices already in the room (phones, laptops, toys that record and replay speech, talking dolls that strangers can use to listen and speak to a child) do the bugging.

### Passive attacks

- Conducted leakage (Hijack) travels over power and signal lines; radiated leakage (Tempest) travels as RF; each often has some of the other.
- Civil equipment is shielded only enough not to interfere with radio and TV, far short of preventing exploitable leaks. Military design separates red equipment carrying classified data from black equipment connected to the outside with filters and shields; mixed red-black devices are hard, and filtering hundreds of cables in an operations room with strict configuration control costs millions.
- CRT monitors broadcast their image as a TV signal; flat panels leak too, typically through the video link in a laptop hinge, readable several rooms away. Fax machines, shielded serial cables and Ethernet leak; an ATM's card and PIN data were recovered from eight metres. Most businesses ignored the problem as shielding and jamming are expensive.
- The zone system ranks equipment by the distance at which emissions stop being exploitable: zone 0 about one metre (safe with an attacker behind plasterboard), zone 1 about 20 metres, zones 2 and 3 about 120 and 1,200 metres. Commercial equipment is usually zone 2, some noisy devices zone 3. Keep the most sensitive processing on the quietest equipment farthest from the perimeter and shield only where needed. After the Cold War governments admitted that real attacks almost only target high-value sites an opponent can get near, such as diplomatic missions, and even then only when malware cannot do the job.
- Soft Tempest filters information-bearing high frequencies out of displayed text in software (a low-pass filtered font looks almost the same to the user but radiates far less), gaining about one zone on old monitors.

### Active attacks

- Software can turn a computer into a radio transmitter by modulating its display or other activity, so malware can exfiltrate data from an air-gapped machine to a nearby receiver. Intelligence agencies studied deliberately induced emanations; Tempest testing therefore simulates malware driving the device to leak the worst case.
- Nonstop: a nearby transmitter (a mobile phone, a ship's radar) induces currents in sensitive equipment that get modulated with data and re-radiated, which is why phones were once banned near classified kit and why ships and aircraft with powerful radios worry about it.
- Commercial uses exist: TV licence detector vans locate receivers by oscillator leakage, and venue operators have logged which station drivers' car radios were tuned to as they entered car parks (from the 2nd edition).

### What goes wrong

- Embassy threats are real: an embassy housed between floors of the local secret police must shield equipment, and its cleaners will be paid to loosen shielding gaskets and change bug batteries.
- A defence contractor ignored emission standards on coast guard vessels (wrong cables, broken red-black separation, bad grounding, missing filters) as part of a generally botched job.
- Smartphones were never designed to resist an attacker in the next room with good radio equipment, and private keys have been extracted from them by passive RF monitoring; if malware can pin the clock frequency, the attack reduces to timing analysis.
- Mounting Tempest attacks in a real town is much harder than in theory, and governments are rightly more relaxed than during the Cold War; the private sector, by contrast, was badly hit by power and fault attacks (from the 2nd edition).

## Attacks between and within computers

### Covert channels

- Any shared resource not allocated in fixed slices lets a high process signal to a low one: disk fullness (storage channel), CPU load (timing channel), process IDs, file locks, access times. Noise, such as randomized clocks, reduces capacity, but some always remains.
- Multilevel systems aimed for about one bit per second, which stops bulk leaks of imagery but not a 256-bit key, one reason intelligence agencies distrusted software crypto. Networks make it worse: DNS is a covert channel hard to block because of its legitimate use, and malware has used it to exfiltrate card numbers.
- Transfer: in data-loss prevention, assume a compromised process can always leak small secrets such as keys through some channel; protect keys by keeping them out of reach, not by hoping to close every channel.

### Timing analysis

- Public-key implementations that multiply only when an exponent bit is one leak the key through total running time; statistical guessing bit by bit recovers it. A remote attack extracted a web server's private key by timing about a million decryptions; blinding prevents it but was not enabled. TLS, proven secure in theory, has seen roughly one implementation attack a year since, mostly side channels.
- Table-based AES leaks through cache misses on S-box lookups; a naive implementation falls to a few hundred observed encryptions. Padding checks and error handling leak too.
- Transfer: use constant-time implementations from maintained libraries, blind private-key operations, compare secrets with constant-time functions, and return uniform errors and timings for padding, MAC and decryption failures.

### Power analysis

- Measuring a device's current through a small resistor reveals which instructions run and the data on the bus (the number of bits that change, sometimes each byte's bit count). A car immobilizer's service password was recovered one byte at a time by watching the trace change on a correct guess. EEPROM writes are especially loud: a PIN retry counter about to be decremented shows a current spike, letting an attacker cut power before the write.
- Differential power analysis (1998) needs no implementation knowledge: collect a few hundred traces with known plaintext or ciphertext, guess a few key bits feeding one S-box, split the traces by the predicted output, and average; the right guess shows a peak. Every smartcard then sold was vulnerable, and a rogue terminal could attack customers' cards at scale.
- Defences: protocol design so no key is used twice in an observable way (EMV derives a session key per transaction from a counter); randomized clocking to frustrate alignment; masking that changes the internal representation on every run (also helpful against fault attacks on public-key code); dedicated hardware crypto engines. Testing for resistance is specialist work.
- Variants: cache misses show in power as well as time, so constant-cycle padding alone does not stop them; electromagnetic analysis with a tiny coil over the chip localizes signals; laser illumination of one transistor during power analysis isolates individual bits; template attacks build statistical models of each instruction's power profile and are the state of the art.
- A worm spread between smart light bulbs after power analysis recovered the single AES key, shared by millions of bulbs, that authenticated firmware updates; the same key was misused for encryption and MAC, and protocol bugs helped. In a dense city the infection could sustain a chain reaction. Never protect a fleet's update channel with one symmetric key in every device; sign updates with a private key kept off the devices.

### Glitching and differential fault analysis

- Glitches on clock or power lines can make a smartcard skip instructions (one card tolerated a doubled short clock pulse, executing a no-op instead of a branch), bypassing access checks or stitching together the card's own code into new programs.
- Fault attacks on public-key crypto: an RSA signature computed with the Chinese remainder theorem that is right modulo one prime and wrong modulo the other reveals the factorization from a single faulty output. Setting known memory bits to zero one at a time and checking whether encryption output changes reads a key; lasers made this routine.
- Lasers on MEMS microphones inject audible commands, letting an attacker in the garden tell a voice assistant to unlock the front door.
- Combination attacks mix active and passive methods, such as a power glitch to brighten optical emission at a chosen instant.
- Defences (from the 2nd edition): timing jitter frustrates naive glitching but not an attacker who watches the power trace in real time, and faults rarely need precise timing; defensive programming (decrement retry counters before checking, verify signatures before output) closes many holes; reset circuits integrated with clock monitors make tampering with the monitor stop the card working at all; dual-rail, self-timed balanced logic propagates an alarm on any single upset and cut data-dependent power by about 20 dB, at roughly three times the cost of standard logic.

### Rowhammer, CLKscrew and Plundervolt

- Rowhammer: repeatedly accessing a DRAM row flips bits in neighbouring rows at predictable places. It was turned into kernel privilege escalation, then into flipping a co-tenant virtual machine's stored public key to a weak one to subvert SSH authentication and forge update signatures. Vendor target-row-refresh defences were bypassed by fuzzed access patterns on about a third of chips tested, and a read variant (RAMBleed) infers neighbouring bits even through error-correcting memory.
- Power management becomes a fault injector: overclocking through frequency scaling broke a phone's trusted execution environment (CLKscrew); undervolting through an undocumented interface faulted multiplication and AES instructions on desktop CPUs, leaking RSA and AES keys and enclave memory (Plundervolt). Microcode patches followed, but more such attacks are expected.
- Fixes cost power or complexity (faster refresh, less aggressive scaling, probabilistic neighbour refresh). Chip vendors must involve security engineers at design time, since fixing a widely used process or CPU afterwards is expensive.

### Meltdown, Spectre and enclave side channels

- Cache timing across hyperthreads leaked AES operations; branch prediction analysis could extract an RSA key from one signature; last-level cache prime-and-probe broke cross-core isolation and recovered GPG keys; cache attacks extracted keys from SGX enclaves, and privileged OS code can induce cache misses that leak enclave data, which the vendor declared out of scope.
- Meltdown races memory access against the privilege check and reads forbidden memory through the cache. Spectre trains branch prediction so the victim speculatively touches secrets, leaving cache traces; the CPU's architectural results stay correct while timing depends on secrets. Meltdown reads the victim's data directly; Spectre tricks the victim into revealing it.
- Variants keep arriving: Foreshadow against SGX and system management mode, then ZombieLoad, Fallout, RAMBleed, Load Value Injection and cross-core leaks. Verification tools check that logic gives the right answer, not how long it takes, so design-time detection is weak. Mitigations cost up to about 15% performance on some workloads; new speculation barrier instructions take years to reach silicon, toolchains and programmers.
- Treat any cryptography on a CPU shared with untrusted code as at risk through the 2020s. Hardware crypto engines that run in constant time are one answer, with their own problems.
- Current note: further microarchitectural attacks (for example Downfall, Zenbleed, Inception and GoFetch, the last abusing data memory-dependent prefetchers on Apple silicon) continued to appear after 2020; keep microcode, kernels and hypervisors patched, prefer dedicated or isolated cores for key handling in multi-tenant settings, and do not assume enclaves or confidential-computing VMs are side-channel proof.

## Environmental side channels

Techniques transfer: once someone learns to recover text from typing sounds, the same model works on keystroke timings seen on the network or through device motion.

### Acoustic

- Agencies recovered cipher machine settings via a phone bug in 1956; typewriters were bugged (magnetically) for years.
- Interactive SSH sends each keystroke in its own packet, so encrypted packet timing gives inter-key intervals worth about one bit per keystroke pair, a factor of about fifty when guessing a password.
- Keys sound different: neural networks recognised key presses with a few percent error; with ten minutes of English typing on an unknown keyboard, clustering plus language statistics decoded text without ever touching that keyboard. PC capacitors emit high-frequency sound that leaks crypto keys.
- Deep learning made it easier: a call partner can reconstruct much of what you type during a voice call; finger movements on a phone modulate Wi-Fi channel state, so a rogue hotspot infers keystrokes; one phone app can recover PINs typed into another from tap sounds using two microphones and time-difference-of-arrival processing, even when entry is protected by a trusted execution environment.
- Current note: interactive SSH clients now send chaff to mask keystroke timing (OpenSSH 9.5, 2023); voice-call and conferencing apps remain a keystroke-acoustics exposure.

### Optical

- Shoulder surfing at ATMs, hidden cameras over PIN pads, and keys copied from photos with 3-D printers.
- Diffuse reflected glow from a CRT monitor on a face or shirt, read with a telescope and photomultiplier, reconstructs the screen; intelligence agencies reportedly used this against embassies.
- Status LEDs on modems, routers and storage devices often carried the serial data itself, readable by telescope.
- A hanging light bulb vibrates with speech in the room, readable passively from across the street with a telescope and photodiode.

### Other channels

- Thermal: clock skew measured remotely through timestamps varies with temperature and CPU load, so a hidden server's load, and over time its rough location from day and season patterns, can leak, weakening anonymity services.
- Smudges on touchscreens reveal pattern locks and PINs.
- Motion sensors: phone accelerometers and gyroscopes reveal PINs and unlock patterns (a gyroscope guessed 4-digit PINs about 80 times better than chance), and a phone on a desk can decode a nearby keyboard; the camera plus microphone works as a virtual gyroscope; gesture typing leaks between apps through shared interrupt state; smartwatches reconstruct both PIN entry and keyboard typing.
- Scale: of 88,000 Play Store apps, over 12,000 could exploit such channels but only 61 did. Not yet a crisis, but every new sensor and smart object adds channels and confinement grows harder.
- Current note: mobile platforms now throttle background sensor sampling rates and restrict access to some sensors, which mitigates but does not remove these channels.

## Social side channels

- Application-level context leaks: pizza deliveries to a defence ministry signal an operation; a patient's confidential clinic visit leaked when an insurer, knowing the clinic had done a test, did not recall her for it.
- De-identifying records does not make them non-sensitive; repeated scandals undermined that pretence and contributed to stronger data protection law. Privacy as contextual integrity explains the harm: data from one context (a clinic) reaching another (a newspaper). Advertising-driven mass collection without real opt-outs leaks more than device side channels.
- Transfer: treat de-identified datasets, logs and analytics exports as personal data; check what joins, timings and absences reveal.

## How serious are side channels?

- Planted bugs and device malware are the dominant practical threat in government and industry alike.
- Classical Tempest matters mainly for high-value targets an adversary can get close to; governments rightly relaxed after the Cold War.
- Power, timing, fault and microarchitectural attacks have hit industry hardest; devices survive through a patchwork of mechanisms that depend on capable designers whose managers stay worried, and few customers pay for real resistance. Even security-certified TPMs and virtual TPMs leaked ECDSA keys to timing attacks decades after the technique was published, and one led to a real VPN attack.
- Attacks get cheaper: software-defined radios are now ubiquitous, machine learning improves every class of side-channel analysis, and complex supply chains make fixes slow or uneconomic.

## Related

- `../TamperResistance/tamperResistance.md` — probing, optical and fault attacks on chips and their defences.
- `../AdvancedCryptographicEngineering/advancedCryptographicEngineering.md` — enclaves, hardware crypto engines and API attacks.
- `../MultilevelSecurity/multilevelSecurity.md` — covert channels and their capacity limits.
- `../InferenceControl/inferenceControl.md` — social side channels and re-identification.
- `../ElectronicAndInformationWarfare/electronicAndInformationWarfare.md` — EMC, EMP and high-power RF attacks.
- `../Biometrics/biometrics.md` — smudge and latent-print leakage.
- `../../Fundamentals/Cryptography/cryptography.md` — RSA fault fragility and safe implementation.
- `../../Fundamentals/DistributedSystems/distributedSystems.md` — clocks and timing as a shared resource.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — creepware, bugging and data collection.
