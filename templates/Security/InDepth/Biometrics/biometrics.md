---
name: security-biometrics
description: "How to choose, deploy and reason about biometric authentication and identification: false accept and false reject trade-offs, ROC and equal error rate, verification versus identification and the birthday problem, attended versus unattended use, handwritten signatures and their legal context, photo ID and human face matching, deep-learning face recognition and its bias, fingerprints for identity checks and forensics, iris codes, voice and deepfakes, other modalities, spoofing and liveness, template inversion, collusion, compulsion, exclusion and fallback, based on Chapter 17 (Biometrics) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 2nd edition. Use when adding fingerprint, Face ID or other biometric unlock, KYC or identity verification with selfies and document photos, face matching or face search, voice authentication, liveness detection, deduplication of enrolments, or storing biometric templates, or when the user mentions FAR, FRR, EER, ROC, spoofing, presentation attack, deepfake, facial recognition, AFIS, iris, or BIPA."
---

# Biometrics

Biometrics identify people by a body feature (face, fingerprint, iris, hand), an ingrained skill or behaviour (signature, typing), or both (voice). They are not secrets: your face and fingerprints are on public view, can be copied, and cannot be changed after a breach. Treat a biometric as evidence that a live, present human resembles an enrolled template, with error rates that depend on the population, the environment, the threshold and whether anyone is watching. Biometrics work best in attended operation, assisting a human rather than replacing one; they are weakest unattended, at large scale, for identification rather than verification, and as courtroom evidence. Much of their historical effect came from deterrence rather than accurate identification.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Treat a biometric as evidence of resemblance, not a secret**: it is public, copyable, and cannot be changed after a breach, so never rely on it alone where revocation matters.
- **Choose the operating point from the application**, setting separate thresholds for low-risk unlock and high-risk actions, and accept that every threshold trades fraud against wrongly rejected users.
- **Recompute error rates for the real gallery size** before reusing a one-to-one verification system for one-to-many search or deduplication, since false matches grow with the square of the population.
- **Keep biometrics attended where possible**, and where unattended add liveness checks and unpredictable challenges against photos, moulds, replays, and synthetic voice or video.
- **Measure accuracy on a large, diverse population** and report errors per group, including who failed to enrol, instead of trusting vendor figures that silently exclude hard cases.
- **Provide a fallback of comparable strength** for people who cannot use the biometric, so attackers cannot force everyone onto a weaker path.
- **Match on the device and never expose similarity scores**, because templates are personal data and score feedback lets attackers rebuild a recognisable face or print.
- **Present matches as probabilistic with error rates**, show human reviewers several candidates including known non-matches, and shield them from biasing context.

### Red flags

- Treating a biometric as a secret or as a password that can be revoked.
- Unattended biometric checks without liveness or presentation-attack detection, or raw similarity scores exposed to callers.
- A vendor accuracy claim with no population description, excluded users, or operating point.
- A one-to-one verification system reused for one-to-many search, deduplication or evidence without recomputing error rates for the database size.
- Fusing biometrics on the assumption that both error rates fall.
- No fallback for users who cannot enrol, or a fallback much weaker than the biometric.
- Face matching or face search deployed without bias testing across demographic groups, or without checking biometric privacy law.
- Voice used to authorize payments or account recovery.
- Templates or face images stored unencrypted, centrally, or shared with third parties on the theory that templates are not personal data.
- Forensic or fraud decisions presented to users or courts as certain.
- Human reviewers shown only the system's top candidate.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Verification or identification, and the gallery size | Matching mode and thresholds appropriate to it | Error rates measured at the real gallery size, including birthday-effect false matches |
| Operating point on the ROC curve | Configurable threshold; separate thresholds for unlock, payment and recovery | Tests on a diverse population report false accept and false reject per group, with no silent exclusions |
| Attended or unattended operation | Presentation-attack detection and liveness for unattended use; challenge-response for voice | Spoofing tests with photos, masks, moulds, replays and synthetic media |
| Fallback path for people who cannot use the biometric | Alternative with comparable assurance | Review that attackers cannot force the fallback to bypass the stronger check |
| Template storage and privacy basis | On-device matching where possible (secure enclave), encryption, no score oracle, retention limits | Privacy review against applicable law (GDPR, BIPA, EU AI Act); test that APIs do not leak similarity scores |
| Role of human reviewers | Show several candidates including known non-matches; record reviewer decisions | Audit of reviewer consistency and context bias |
| Use of biometric results as evidence | Logs with error-rate context and freshness | Review that outputs are never presented as infallible |

- Current note: for consumer authentication prefer passkeys (WebAuthn and FIDO2), where the phone's local biometric only unlocks a device-held private key and the template never leaves the device, over server-side biometric matching.

## The landscape

- Three changes since 2008: state programmes at enormous scale (India's Aadhaar holds iris codes and fingerprints of over a billion people; travel documents, visitor fingerprinting and border face booths), a step change in face recognition from deep neural networks since 2012, and fingerprint and face unlock on hundreds of millions of phones that now guard people's whole digital lives.
- The market grew from tens of millions of dollars in the late 1990s to tens of billions by 2019.

## Error rates and how to read them

- Every biometric trades false accepts (fraud) against false rejects (insult). In the literature these are type 1 and type 2 errors. The threshold moves the system along a receiver operating characteristic (ROC) curve; the equal error rate (EER) is where both are equal.
- Pick the operating point from the application: a filter that sends cases to human review can tolerate a high EER, a shop till cannot tolerate one failure in a hundred.
- Banks once set a target of 1% fraud with 0.01% insult; signature and fingerprint systems still cannot meet it.
- Vendors flatter their numbers by excluding "goats", people whose templates classify badly (no eyes for iris, worn fingertips for fingerprints). Ask who was excluded from the test population; this also hides social exclusion.
- Populations are uneven: besides goats there are lambs, easy to impersonate, and wolves, good at impersonating others. Test on large, diverse populations before deployment.
- Combining two biometrics does not simply lower error. Requiring both lowers false accepts and raises false rejects; accepting either does the reverse. Fusing a strong biometric with a weak one can be worse overall (from the 2nd edition).
- Identification is much harder than verification because of the birthday problem: comparing everyone against everyone creates about N squared over two pairs, so with a one-in-a-million false-match rate a database of a little over a thousand people probably already contains a false match. A system built for one-to-one authentication may fail when used for one-to-many search or as evidence.
- Rule of thumb for fingerprints: one finger may do to verify a claimed identity; checking against a watch list of millions needs all ten.

## Handwritten signatures

- Signatures are easy to forge but have worked for centuries because of context, especially liability rules. Where law voids forged signatures, the bank bears the risk, so banks prefer PINs and tokens that shift it to customers; where law makes banks liable for the electronic systems they deploy, they kept signatures longer. Couriers collect signatures because nothing else works for every recipient.
- Acceptance of a forgery depends on how carefully it is examined; many card signatures are never looked at. In experiments professional document examiners misattributed about 6.5% of documents and untrained people about 38%, money did not improve the untrained, and examiner errors track their preconceptions and the context they are given. Bare signatures will do worse than the handwriting samples tested.
- Not signing the back of a card can benefit the cardholder, because a thief then has nothing to copy and a random signature is easier to disown.
- Legally, a signature's essence is intent: a mark or a typed name at the end of an email can bind, unless a specific rule says otherwise. Formalities (witnessed signing, government photo ID for know-your-customer, writing for property sales, notarization, initialling each page) come from tax, insurance and anti-money-laundering rules and vary by country; clashing conventions cause real disputes. Signatures are rarely contested in court because context usually shows who did what.
- Electronic signature law: US law validated click-to-agree contracts; the EU's eIDAS regulation makes member states accept approved electronic signatures and now allows cloud signing services, even though the signer's phone or laptop may be insecure. Such services produce a machine-drawn "signature" plus a provider-verified electronic signature you must trust.
- Automatic signature verification began with cheque processing, where operators compared images only above a value threshold. Signature tablets capture dynamics (pen speed, lifts). Tablet EER is around 1% at best, optical comparison several percent: acceptable as a filter for human review, unacceptable at a till.

## Face recognition

- Humans are adapted to recognise faces of people they know, but are bad at matching strangers to photos. In a supermarket experiment, experienced cashiers with time and no pressure could not tell a genuine but dated photo from a deliberately chosen lookalike, and some could not tell a good genuine photo from a random one of the same sex and race. Real conditions are worse, and many stores do not pass on rewards for catching stolen cards. Photo cards still cut fraud, so their benefit was deterrence.
- Eyewitnesses misidentify in about a fifth of line-ups, the main cause of wrongful imprisonment.
- Photo ID bootstraps most other credentials: passwords and smartcards are often issued after someone shows a photo document when hired or opening an account. A weak photo check weakens everything issued after it.
- Automated face recognition covers problems of rising difficulty: cooperative verification at a passport booth, forensic matching against poor CCTV, and real-time surveillance of crowds against large watch lists.
- Early deployments were largely theatre: a borough publicised crowd scanning that had only a couple of dozen faces enrolled and never matched one, yet crime fell; city and airport trials after 2001 found nothing useful. Detecting duplicate driving licence applications was a sensible use, since catching a fraction of fraudsters is still worthwhile.
- Around 2001 face recognition had nearly 10% single-attempt EER, and a 2005 passport trial recognised only about two thirds of users and under half of disabled participants; it was still adopted as the international passport standard, with booths referring mismatches to a human.
- Since 2012, convolutional networks cut error rates by an order of magnitude. NIST vendor tests report the best algorithms finding matches in galleries of 12 million with miss rates near 0.1%, but with about 5% of searches needing human adjudication; some handle side views against frontal galleries. The best ROC algorithms take time linear in gallery size; several reference photos per person roughly double accuracy by allowing for ageing; blur, video-to-still and visible-to-infrared matching remain hard.
- Measured bias: US-developed algorithms gave more false positives for Asian, African American and Native American faces in one-to-one matching, and the highest one-to-many false positives for African American women; Asian-developed algorithms did equally well on Asian and white faces. Remaining errors come from ageing, injury, poor images and second faces in shot such as a printed T-shirt.
- The best deep networks perform within the range of forensic examiners and super-recognisers, and humans plus algorithm do best.
- Face recognition is becoming mass surveillance: real-time tracking of everyone on camera, classifiers that flag ethnic minorities, quarantine enforcement by hundreds of thousands of cameras, and private firms with larger face collections than police, offering identification of strangers to anyone. Pushback includes class actions over faces scraped into training sets without consent under state biometric privacy law, city bans on police use, large vendors pausing or stopping sales to police after misidentifications, and a court ruling that police live face recognition breached privacy, data protection and equality law. A system trained on mugshots will always name its closest robber, which can be lethal with trigger-happy police.
- Special hardware helps: phone face unlock projects tens of thousands of infrared dots, copes with makeup and beards, and claims one-in-a-million false accept versus one in 50,000 for the earlier fingerprint reader, yet siblings can often unlock each other's phones.
- Current note: laws now regulate this directly, including Illinois' Biometric Information Privacy Act (with large settlements), GDPR's special-category rules for biometric data, and the EU AI Act (2024), which bans untargeted scraping of facial images and restricts real-time remote biometric identification in public spaces. Check the jurisdiction before building face search or storing face templates.

## Fingerprints

- Automatic fingerprint identification systems classify ridge minutiae (endings, branches) and sometimes pores. Fingerprints were rediscovered many times; modern use began in colonial India against pensioner impersonation and paid jail substitutes, then crime-scene use and Galton's classification. Henry's indexing (one bit per finger for a whorl, giving 1,024 bins) made large files searchable.
- Bertillonage, indexing criminals by body measurements, preceded fingerprints and returned as hand geometry, used for nuclear-site entry and frequent-traveller lanes with about 1% single-attempt EER (from the 2nd edition).
- Two uses: identity checks (the main US use) and crime-scene forensics (the main European use).

### Verifying positive or negative identity claims

- Negative claims (I am not on the list) are checked against blacklists: national fugitive and criminal-record systems, clearance and child-care background checks with continuing alerts on later arrests, and border systems holding hundreds of millions of visitor prints against watch lists.
- Positive claims (I am this person) cover building entry, welfare and bank customers where ink fingerprints were already common; Aadhaar checks uniqueness so no one can claim twice, and has become mandatory for many services.
- Some banks fingerprint non-customers cashing cheques and roughly halve fraud; a van-hire firm takes a thumbprint to hand to police if a van is misused. These are deterrence and forensics, not authentication.
- Scale and fingers: a two-finger border scheme with millions on the watch list was swamped by false matches (0.31% false match, 4% missed match), so it moved to ten prints. The EU is adopting four prints plus face. Good systems have just under 1% EER per finger; distortion tolerance added to cut false rejects causes false accepts. Deterring and detaining returning fugitives needs about eight of ten fingers matched.
- Operational cost dominates: about a fifth of people failed to enrol properly in a ten-print trial, verification took over a minute, and an airport receiving 300 arrivals every 15 minutes needs about ten extra immigration lanes.
- Errors cluster: manual workers and pipe smokers wear their prints, the young and old have faint ones, amputees, people with extra fingers and the rare people with no ridge patterns fail; a scar once crashed a scanner.
- Attacks: distracting or bribing the officer to take fingers in the wrong order so the record is filed under the wrong index; gelatin moulds that fooled all eleven commercial readers tested; breathing on a capacitive sensor to revive a previous user's latent print; lifting latents with tape; rubber fingers against thermal sensors; a minister's fingerprint reconstructed from photographs; masterprints that match at least one stored partial print for about 6% of users, because phones store 8 to 12 partials and accept any; an ultrasonic phone reader that enrolled the screen protector, letting anyone in; harvesting prints from social-media photos.
- Fingerprints are not secret: police can press a suspect's or dead person's finger to a phone, and state databases leak (one breach exposed fingerprints of millions of US federal employees). Low-assurance uses (car parks, school libraries) spread templates further.
- Even cheap welfare readers with errors near 5% cut welfare rolls sharply, mostly through deterrence.

### Crime scene forensics

- Crime-scene prints matched above some threshold are often enough to convict. Thresholds vary (16 points in the UK historically, 10 or 8 elsewhere, no fixed number but certified examiners in the US), so poorer prints may be used and challenged.
- The McKie case broke confidence in "infallible" 16-point matches: a police officer's misidentified print was confirmed by four examiners, no independent UK expert would testify, US experts did, she was acquitted, the convicted murderer's conviction fell, examiners were prosecuted unsuccessfully, and she eventually won substantial compensation. US cases followed: a man freed after DNA contradicted a print, and a lawyer wrongly linked to the Madrid bombing by a match the FBI called beyond doubt.
- Examiners shown their own earlier matches, with misleading context, contradicted themselves; most experts were inconsistent across repeated prints. Proficiency tests show about 1% error, which misleading context can push to 10% or over 50%. Yet forensic bodies treated anything short of certainty as misconduct.
- Lessons: latent prints are noisy and examiner bias matters most in the hard cases; a tiny per-comparison error becomes certain error once thousands of prints are searched against millions of records, and linking national databases worsens it; believing a mechanism infallible breeds carelessness (nobody raised the point threshold when computers arrived) and suppresses independent checks (randomized multi-examiner matching with disclosure of disagreement); and an assumption of infallibility makes the eventual failure worse because procedures, culture and law grow up to deny it.
- A correct match may still mislead: prints can be transferred or moulded (most fabrication cases involve police), and defendants can claim framing.
- US courts must screen forensic methods for reliability, and the zero-error-rate claim for fingerprints is now widely ridiculed. Most forensic methods except DNA have weak scientific grounding.
- Transfer: never present a matching score or a model output as certain. Report error rates, blind reviewers to context where possible, and design for false positives at the database size you will actually run.

## Iris codes

- Iris recognition has by far the best lab error rates. Every iris appears unique, including between twins and between one person's two eyes, is protected by the cornea, stable through life, formed chaotically with limited genetic influence, and has many more degrees of freedom than a fingerprint.
- The iris image is converted by wavelet transform into a 256-byte code; codes from the same eye typically agree in about 90% of bits, which makes matching simple and fast. Tests found zero false accepts, EER better than one in a million, and in theory under one in a trillion false accepts at one in ten thousand false rejects.
- In the field, false rejects are far higher (eyelashes, hangovers; 4 to 9% in trials, higher for disabled users), and failure to enrol hit 10%, more among black, older and disabled participants.
- Capture needs infrared light and several hundred pixels of iris; cooperative users stand within a metre, but pan-and-zoom cameras can capture iris codes covertly from people walking down a corridor, and costs fell when the patent expired.
- Deployments: a Gulf state detecting expelled people returning with new, corruptly obtained passports (hundreds of thousands stopped); Aadhaar, which deduplicated a billion residents and now also feeds fingerprints to police.
- Attacks: photographs of an iris against unattended readers, defeated by liveness checks such as natural pupil oscillation that cheap readers omit, and printed contact lenses if liveness spreads; pupil-dilating eye drops, countered by holding travellers until their eyes recover. With Aadhaar, the main abuses happen around the system (exclusion of disfavoured groups from registration that services then demand) rather than through it.
- Iris is the one biometric that can deliver automatic recognition with essentially zero false accepts in the right conditions. Humans cannot check iris matches at all.

## Voice recognition and morphing

- Speaker recognition amplifies the idiosyncrasies that speech recognition ignores. Subproblems: text-dependent or not, noise, real time, verification or identification among many.
- Uses include forensic matching of recorded calls, phone banking, military personnel, and check-in calls by people under reporting orders, combined with caller location.
- A bank's voice authentication was beaten within a year by a reporter's non-identical twin.
- Recordings can be cut and spliced into new messages, an old military deception technique, and deepfake tools now morph voice and video in near real time; criminals have already used a cloned chief executive's voice to get another executive to send €220,000. The victim of voice spoofing may be a human, not a machine.
- Current note: generative voice cloning from seconds of audio is now commodity, so treat voice as unfit for authenticating payments or account recovery, and verify high-value requests through an independent, pre-agreed channel.

## Other systems

- Keystroke dynamics (descended from identifying telegraph operators by their "fist") had little commercial success; vein patterns were the worst performer in national trials; hand geometry is simple and fairly robust.
- Stylometry identifies authors of text or code by style, used against cybercrime forum posters, extremists and plagiarists. People can disguise their style if they try, but most do not, and attempted disguise is often detectable.
- Proposals include facial thermograms, ear shape, gait, lip prints, heartbeat signals and scent.
- DNA is valuable in forensics and paternity but slow and costly; identical twins (about one in 120 white people has one) limit it; it reveals growing amounts of personal information; sloppy labs produced false matches; national databases accumulate mistyped names and false identities until false positives become an operational and political problem; courts have condemned retaining innocent people's DNA; and police access to consumer genealogy databases raises new privacy issues.

## What goes wrong

- Ordinary blunders: a biometric access vendor left its database of thousands of client organisations exposed online; a ride-hailing firm lost its licence partly because a photo-check bug let banned drivers re-register. Believing a system infallible makes operators careless.
- Environment: noise, dirt, vibration and lighting degrade biometrics as they do alarms and seals; alcohol and stress affect voice. Moving from closed to open, small to large, attended to unattended, cooperative to hostile users, or verification to identification can break a working system.
- Freshness: a fingerprint's age cannot be determined, prints in public areas prove little, and cleaning schedules can become evidence, so unexpected things enter the trusted computing base.
- Replay and spoofing: moulds, photos, contact lenses, recordings, and in pension systems the proverbial severed finger. Casual latent prints are often too poor to use, but attacks happen. Defences include unpredictable spoken challenges and video liveness checks such as watching a face respond to changing screen colours.
- Exclusion: the old, manual workers, people with dark eyes or large pupils, disabled people and illiterates are recognised less reliably or not at all. Calling them goats is discriminatory; a socially regressive system invites legal challenge and impostors who feign disability, and can be unlawful (a government shipped a passport photo app knowing it failed for black users). Using two modalities, as Aadhaar does, helps.
- Fallbacks: there must be a fallback for those who cannot use the biometric. If it is weaker, attackers will force its use; if it is as strong, question why the biometric is needed (from the 2nd edition).
- Collusion: a user can deliberately enrol badly (childish signatures, worn fingertips, enrolling a voice while drunk) or give an accomplice a mould, then disown the accomplice's transactions with an alibi.
- Compulsion: police can force a finger onto a phone or hold it up to a face; resisting face unlock means closing the eyes and distorting the face.
- Templates are personal data: hill-climbing against a matcher that reports similarity scores rebuilds a recognisable face (and works against fingerprints), exploding vendor claims that templates are anonymous one-way hashes.
- Digitization changes protocols: chip passports can be cloned or their data replayed, which breaks the old bail practice of surrendering a passport once fast-track gates read biometrics; and a malformed image in a signed chip crashed readers, raising the prospect of exploiting the reader itself (from the 2nd edition).
- Human-machine disagreement: humans cannot check iris codes; when a guard and an algorithm disagree about a face, or a database shows an examiner its top candidate, the human is biased toward the machine. Design systems that support human judgement, for example by mixing known non-matches into candidate lists to test examiner alertness.
- Some religious groups object to biometric marks on principle; expect cultural resistance.

## Related

- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — passwords, human recognition limits and usability of authentication.
- `../../Fundamentals/AccessControl/accessControl.md` — where biometric authentication feeds authorization.
- `../SecurityPrintingAndSeals/securityPrintingAndSeals.md` — photo IDs, document alteration and inspection levels.
- `../LocksAndAlarms/locksAndAlarms.md` — the same false-alarm trade-offs in alarm systems.
- `../NuclearCommandAndControl/nuclearCommandAndControl.md` — origin of iris recognition in plutonium-store access control.
- `../TamperResistance/tamperResistance.md` — protecting templates and matching inside secure hardware.
- `../BankingAndBookkeeping/bankingAndBookkeeping.md` — signature liability and cheque processing.
- `../../PoliticsAndManagement/SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — mass face recognition, DNA databases and privacy law.
- `../InferenceControl/inferenceControl.md` — re-identification risks from biometric and DNA data.
