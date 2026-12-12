---
name: security-access-control
description: "Access control across hardware, operating system, middleware, and application layers: the access matrix, groups and roles, ACLs and capabilities, Unix, Windows, macOS, iOS and Android models, DAC versus MAC and trusted boot, databases and browsers, sandboxes, virtual machines and containers, protection rings, enclaves and CHERI, and the attacks that defeat them (stack smashing, use after free, injection, races, ROP, Spectre, confused deputies), based on Chapter 6 (Access Control) of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when designing permissions, roles, or authorisation checks, granting an app, service, container, or cloud identity privileges, running code as root or admin, handling untrusted input that reaches a database, shell, or parser, or reviewing sandboxing and isolation, or when the user mentions RBAC, ACL, capabilities, least privilege, IAM, SELinux, setuid, CSRF, CORS, SQL injection, buffer overflow, TOCTOU, containers, or enclaves."
---

# Access Control

Access control decides which principals (people, processes, machines) may do what to which resources, and its real job is to limit the damage any one user, program, or group can do by mistake or malice. It exists at every layer, from memory-management hardware through the operating system and middleware to the application, and the higher the layer, the richer the policy and the less reliable the enforcement. Mirror the real trust relationships of the domain, give every component only the privilege it needs, make the safe path the default and easiest path, and assume that bugs, not clever policy, are how most protection fails.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Give every component only the privilege it needs**, and confine any privileged work to a small, separate component, so one bug cannot become a full compromise.
- **Name one authoritative enforcement layer for each rule** and keep the controls duplicated at other layers in step with it, because duplicated controls drift apart.
- **Model rules on the real trust relationships of the domain**, using a small set of functional roles and making stand-ins, dual approval, and delegation explicit.
- **Choose ACLs, roles, or capabilities by the questions you must answer**, including who can reach a resource and how a right is revoked or expires.
- **Never let a privileged component act on a caller's say-so**: check the caller's own authority for every path, URL, or object it names.
- **Keep untrusted input out of interpreters** by passing it only through safe interfaces such as parameterised queries, rather than relying on filters or blacklists.
- **Make each security check and its action one atomic step**, and fail closed when a check cannot complete.
- **Make the safe path the default and easiest path**, prefer memory-safe languages or sandboxed parsers for untrusted data, and revisit every assumption when the deployment environment widens.

### Red flags

- A service, container, or app running as root or administrator, or with a broad cloud IAM role, "to make it work".
- Authorisation checked only in the UI or client, or in one layer while another layer allows direct access (database accounts reachable from outside, admin APIs without checks).
- String-built SQL, shell commands, or file paths from user input; error messages that echo internals.
- Check-then-act on files, paths, or balances without atomic operations; predictable temp-file names in shared directories.
- Privileged components that act on paths, URLs, or object IDs supplied by less privileged callers without checking the caller's own rights (confused deputy, IDOR).
- Logs the administrator can edit; no off-host audit trail.
- Default or blank passwords in images, devices, or seed data; world-readable storage buckets or search clusters.
- Install-time "grant everything" permission requests; apps asking for capabilities unrelated to their function.
- State-changing GET requests, no CSRF defence, or wildcard CORS with credentials.
- New C or C++ code parsing untrusted input without sandboxing, fuzzing, or hardening flags.
- Single sign-on that links a strong system to a weak one without assessing the weakest member.
- Enclaves or containers treated as a sufficient boundary for high-value secrets against co-tenants.
- Access rules that cannot answer "who can reach this resource?" or "what can this user reach?" for revocation or incident response.

### Decisions to hand off

| Decide | Dev implements | Tdd / review verifies |
|---|---|---|
| Roles, groups, and which rules need state (dual control, rosters, delegation) | Role model and stateful approval workflow at the application layer | Tests for each role's allowed and denied actions, including stand-ins and separation of duty |
| Authoritative enforcement layer per rule | Server-side checks on every request; DB and OS permissions aligned | Direct API and database access tests bypassing the UI |
| Least privilege for each process, container, and cloud identity | Non-root users, dropped capabilities, scoped IAM policies, read-only file systems | Policy review; no wildcard permissions; container runs as non-root |
| Representation: ACLs, roles, or capabilities and tokens | Revocation path and token lifetimes | Revocation test: fired user and expired token lose access everywhere |
| Input handling for every interpreter | Parameterised queries, safe APIs, no shell concatenation | Injection tests and static analysis in CI |
| Concurrency on security checks | Atomic operations, file-descriptor-based checks, transactions | Race tests on check-then-act paths |
| Browser defences | CSRF tokens, SameSite cookies, CSP, restrictive CORS | Cross-origin attack tests |
| Language and hardening | Memory-safe language or sandboxed parsers; ASLR, DEP, CFI flags | Fuzzing of parsers; build flags checked |
| Audit trail protection | Logs shipped off-host, append-only | Admin cannot alter shipped logs |
| Platform permissions (mobile) | Request only needed permissions at first use | Manifest review against features |

## Layers of access control

- **Application**: rich domain rules (a call-centre agent sees your account only after you answer security questions, which also stops staff browsing celebrities' accounts; large transfers need a supervisor; social networks have thickets of visibility rules and user privacy settings).
- **Middleware**: databases, bookkeeping systems, browsers. A bookkeeping system enforces that debits balance credits and that state can be reconstructed.
- **Operating system**: files, ports, processes; Android treats each app vendor as a separate user; servers separate VMs and containers.
- **Hardware**: memory-management units decide which addresses a process may touch.
- The same function is often reimplemented at several layers (Android separates apps; the browser separates origins, less thoroughly). Duplicated controls drift apart; know which layer is authoritative for each rule.
- Most real frauds come from staff discovering exploitable application features or abusing features they were trusted with, while flaws in widely shared platforms (such as database software behind many web servers) expose many systems at once (from the 2nd edition).
- Access control only makes sense against an explicit protection goal; write the security policy down (from the 2nd edition).

## The access control matrix

- Model permissions as a matrix of principals against resources with read, write, execute, or nothing. Even the administrator should only read the audit trail.
- Some policies need **triples of (user, program, file)**: in bookkeeping, write access to the ledger should exist only through the accounting program, so neither the clerk nor the administrator can alter entries directly. Generalise "program" to a **protection domain**: the set of processes sharing access rights.
- A full matrix does not scale (50,000 staff by 300 applications is 15 million entries, slow and error-prone to administer). Compress the users (groups and roles) or store the matrix by columns (ACLs) or by rows (capabilities).

## Groups and roles

- A **group** is a list of principals; a **role** is a fixed set of permissions that someone assumes for a time, with a formal handover (the officer of the watch). In most business and government systems the role matters more than the person.
- Combine them: rank or grade as a group, acting duties as a role. A rule such as "transfers over $10m need two approvers, one at least a manager and one at least an assistant accountant" must say how stand-ins count, and what happens when the stand-in holds both.
- Design a small set of functional roles (a bank may need 40 or 50) and keep personally customised rights for a few dozen people.

## Access control lists

- An **ACL** stores a column of the matrix with the resource. Natural where users manage their own files and protection is data-oriented; the core of Unix, Linux, macOS, Android, iOS, and (in elaborated form) Windows.
- Weaknesses: inefficient at runtime (the OS knows the user, not what the program was authorised for), poor for large, changing populations and for time-limited delegation, and hard to audit (finding every world-readable file means scanning millions of ACLs). New technology breaks audit scripts: container ACLs were forgotten and caused many corporate data exposures.
- Revoking a fired employee usually means killing their credentials, because finding all their ACL entries is impractical.

## Unix permissions and setuid

- Classic Unix files carry only read, write, execute bits for owner, group, and world, plus an owner and a group. The kernel runs as supervisor; userid 0 (root) passes every check.
- Because root can do anything, it can also rewrite logs. Protect audit trails by sending them off the machine (another host or a third-party service) or with mandatory controls.
- ACLs name users, not programs, so triples are approximated with **setuid**: a program runs with its owner's privilege. Implementing a three-dimensional policy with two-dimensional tools confuses people, and hurried developers make programs **setuid root**, pushing access decisions into application code written by people who do not know what to check, while the caller controls the environment.
- ACLs handle mutable state badly (dual authorisation, queued approvals); this logic ends up in applications and complicates revocation.
- Traditional ACLs name one user; POSIX extended ACLs allow many named users and groups. In practice developers find the interfaces too fiddly and request far more privilege than needed.

## Capabilities

- A **capability** stores a row: what one principal may access. Checking is fast and delegation is easy (a signed statement handing someone read access to a file for a morning), but finding everyone who can reach a resource, for revocation or incident investigation, is hard.
- Scalable systems end up with de facto capabilities: Unix file descriptors keep working after permissions change; Kerberos tickets grant access until they expire. Public-key certificates are capabilities. Capability machines shipped commercially (Plessey System 250, IBM AS/400), and capabilities now supplement ACLs in Windows, FreeBSD, and iOS.
- Choose the representation that follows the domain. A hospital rule ("nurses may see patients on their ward or discharged from it within 90 days") was first implemented by querying HR and patient administration on every access, which made both systems safety-critical; giving nurses cards with ward certificates fixed it. Working with the grain of real trust relationships improves usability, defaults, error rates, and cost.

## Discretionary and mandatory access control, trusted boot

- **DAC**: the machine owner or administrator controls access and hands out less privileged accounts.
- **MAC**: policy is set by an external authority and binds even the administrator. It began with military multilevel security (Top Secret never flows to Secret), was echoed by safety integrity levels (a dependable system must not rely on a less dependable one) and by DRM (stopping a subscriber sharing with a non-subscriber).
- The Trusted Computing Group's **TPM** measures each boot stage; the hash of what has loaded unlocks the key for the next stage. Windows used this from Vista against persistent malware; other vendors followed; OpenTitan is an open TPM design. The effect is that the real supervisor is the platform vendor, not the owner, and its main purpose is to bind hardware to particular software.

## Platform models

- **macOS**: BSD on Mach with memory protection between applications; root disabled by default, administrators in a group that can elevate; MAC from TrustedBSD protects core components.
- **iOS**: unique pathnames per file; MAC (Domain and Type Enforcement) tamper-proofs the system; app **permissions are capabilities** granted by the user on first use (trust on first use); only Apple-signed apps run, which supports app screening and revenue capture. Sensors can be side channels (accelerometer and gyroscope infer keystrokes). The **Secure Enclave** handles biometrics, payments and key management, trusting neither iOS nor TrustZone, bootstrapped from a fused per-device AES key; ten passcode tries before file keys are released; some keys stay available while locked so notifications work, which gives forensic tools a foothold; it also prevents firmware rollback. An unpatchable boot ROM exploit (Checkm8) later justified that caution.
- **Android**: Linux with each app under its own userid; permissions are capabilities; apps are signed with self-signed developer keys that act as the developer's name and protect update integrity. Install-time all-or-nothing permission prompts failed (users clicked through, flashlight apps took address books to sell), so Android 6 moved to runtime, first-use prompts. SELinux enforces MAC from Android 5; actions need consent from user, developer, and platform.
- **Windows**: NT added take-ownership, change-permission, and delete rights, and allow, deny, and audit entries evaluated with deny first. Domains with one-way trust let resource domains trust the user domain but not the reverse, limiting a compromised departmental administrator. Active Directory organises users, groups, machines, and units, and is giving way to cloud accounts. Group policy acts like capabilities; TLS certificates add another capability layer outside the directory. Vista added trusted boot, closed the kernel to third parties, moved drivers out, introduced **User Account Control** (users run unprivileged and elevate on prompt), virtualised registry writes for legacy apps, and **integrity levels** so low-integrity downloaded code cannot modify high-integrity system files. Later versions added context-based (claims) access, security identifiers, cloud accounts, virtualisation-protected credentials, and certificate pinning. The flexibility serves big enterprises but makes configuration a specialist job.
- Mobile security depends on the whole ecosystem: SIM provisioning, app stores, user culture, business manipulation, and state surveillance.

## Middleware: databases, browsers, and policy languages

- Databases look to the OS like one big file, so the DBMS does the real access control, with mechanisms mixing ACLs and capabilities and complexity rivalling Windows. Some controls are stateful and aim to stop anyone learning too much about too many customers (inference control).
- OS and database controls are often run by departments that do not talk to each other, and glue hacks between them open holes. Database-native accounts bypass the platform's authentication. Databases exposed directly, or behind web front-ends with injection holes, are common. The Slammer worm (2003) spread through a stack overflow in SQL Server.
- **Granularity**: the OS protects files, so per-customer rules (see your own balance, not others') must live in the application (from the 1st edition). **State** (duty rosters, half-approved transactions) and **level** (separate controls at machine, network, application, from different vendors) are the other recurring middleware problems (from the 2nd edition).
- **Single sign-on** consolidates many logons but is hard to engineer, and reduces the security of the best system to that of the worst connected one; crude versions hide passwords in scripts (from the 1st and 2nd editions).
- **Policy languages** (XACML, XrML, SecPAL, and DRM rights languages) vary in what they can express: some cannot state relationships ("Alice is Bob's manager"), others cannot quantify ("any child's guardian may sign that child's report"). Part-time administrators may make fewer mistakes in a language they already know, and security does not compose: systems safe alone can break when joined (from the 2nd edition).
- The higher the mechanism and the more it depends on users' own code, the less dependable it is: fatal Y2K-era clinical errors came from doctors' spreadsheets, not platforms. Treat user-written security logic like user-written safety logic (from the 2nd edition).
- **Browsers** are access-control devices: they run code from parties you do not trust. The **same-origin policy** confines scripts to their origin, but ad networks and trackers undermine it, and attackers launder origin through proxies such as translation services. Defend state-changing requests against **CSRF** with short sessions, anti-CSRF tokens bound to the session, and origin checks. A misconfigured **CORS** policy on a voice assistant let anyone who compromised a sibling subdomain replace a user's skills. Drive-by downloads exploit browser bugs; Chrome isolates tabs in separate processes. Users should reach banks by bookmark, not email links.
- Current note: SameSite cookies, Content Security Policy, and site isolation are now standard browser defences against cross-site attacks; use them alongside tokens.

## Sandboxing, virtualisation, and containers

- A **sandbox** runs untrusted code in a restricted interpreter (the Java VM: no disk or only a scratch area, network only to its origin), an idea carried into JavaScript and smartcard applets.
- **Proof-carrying code** ships a proof that it obeys the local policy, so the host only needs a small proof checker instead of a slow interpreter. Both are narrower than proper supervisor-level confinement (from the 2nd edition).
- **Virtual machines** (IBM VM/370 in the 1960s; VMware and Xen in 2003; hardware support since 2006) power cloud computing. The security claim is that a hypervisor is small enough to review; whether it actually has fewer bugs is an empirical question.
- Client-side VM separation (work and home VMs, Samsung Knox, per-application micro-VMs) is harder than it looks: users move data between VMs by USB sticks and webmail; safe sharing needs per-file trust labels, plugins, clipboard rules, and cookie and single sign-on rules that are heuristics, not verifiable logic. It must be deeply integrated with OS and apps to be usable.
- A **container** is an isolated group of processes sharing the host kernel, built from namespaces, sandboxing, and system-call filtering; it is not a VM. Startups ship careless images: in 2019, 194 of the top 1,000 Docker Hub containers set blank root passwords. Cloud IAM adds yet another access-control layer to get wrong; a biometric firm left millions of photos, fingerprints, and passwords in a world-readable and writable Elasticsearch database.
- Hardware side channels (Meltdown, Spectre) limit what VMs, containers, and enclaves can separate; relying on being hard to find in a big cloud is not a control.
- Current note: software supply-chain attacks on images and dependencies are now a leading risk; pin and scan base images, sign artefacts, and keep an SBOM.

## Hardware protection

- The **protection problem** stops one process interfering with another; the **confinement problem** stops a program communicating except through authorised channels. Military systems also protect metadata (who is logged on, what runs).
- Memory protection integrates with the MMU: segment registers controlled by the OS's **reference monitor**. Early mainframes had two states (authorised or not), so security depended on keeping bad code out of authorised libraries. Multics introduced **rings** of privilege. Calls from less to more privileged code (applications into drivers) are a classic bug site.
- **Intel**: the 8086 had no user/supervisor distinction; the 286 added protected segments and rings; VT-x (2006) made virtualisation clean, since the Popek-Goldberg requirement that every sensitive instruction be privileged was not met by native x86. In practice four levels matter: system management mode, hypervisor, OS kernel, applications.
- **SGX enclaves** (2015) encrypt enclave memory so even root cannot read it, at real cost in time and space; Spectre-class attacks threaten them, signing was delegated so malicious enclaves exist, and enclave malware can mount stealthy ROP attacks on its host. Any threat model must include untrusted enclaves. AMD's memory encryption for VMs suffered inference and data-injection attacks.
- **Arm**: licensed cores from tiny MPU-only parts to large MMU-equipped ones, with hypervisor support from v8. **TrustZone** (2004) adds a secure world orthogonal to user/supervisor mode, hosting a trusted execution environment that usually runs only OEM-signed code; it was kept closed to developers until 2015 and raises the same malicious-enclave, transparency, and auditability issues.
- **CHERI** adds fine-grained hardware capabilities so many sandboxes can share one process cheaply; used throughout an OS it would have blocked most recent zero-day exploits.
- **Security processors**: smartcards with small hardwired access matrices separating secrets of card maker, OEM, network, and bank; bank PIN-handling devices that need an "authorised state" set by two passwords or a physical key, so a supervisor must be present for sensitive jobs (from the 2nd edition).
- Current note: Arm's Memory Tagging Extension and pointer authentication, and Intel's control-flow enforcement (shadow stacks), are now shipping hardware mitigations against memory-corruption exploits.

## What goes wrong

- Big, widely used systems are full of bugs. The vulnerability lifecycle runs from discovery to report, patch, reverse-engineered exploit, and compromise of the unpatched; a minority are exploited before disclosure (zero-days). Monthly patch releases are followed by exploits built from them within a day; almost all widely exploited vulnerabilities were already patched (from the 2nd edition).
- The classic goal was escalating from a user account to root. That matters less now because applications ran as administrator anyway, and because both **targeted attackers** (who want one person's accounts) and **scale attackers** (who want botnets) need no root. Root still matters for rootkits and remote-access trojans used in espionage and fraud reconnaissance.
- **Wormable** exploits spread without human help (Morris worm; WannaCry and NotPetya using a leaked NSA exploit; Mirai taking over IoT devices with default root passwords). Vendors issue emergency patches for them.

## Technical attacks

- **Stack smashing**: an over-long argument overwrites the return address; a landing pad of no-ops leads to attacker code. The Morris worm used the finger daemon in 1988; memory-safety errors were over half of OS exploits around 2000. It has been found in smartcards and HSMs too.
- **Data interpreted as code in another grammar** is the general pattern: type-safety failures and missing input sanitisation.
- **Use after free** is now the leading cause of remote code execution, especially in browsers. Other variants: missing string terminators, undersized buffers to path functions, **format string bugs** (user data treated as a format specification can write to the stack), and **integer overflows, underflows, and truncations** that miscompute buffer sizes (from the 2nd edition).
- **SQL and command injection**: user input reaches an interpreter; error messages help the attacker. Validate input, but prefer designing the attack out by acting on input only in a safe context (parameterised queries); filters for one shell miss another's extensions, and blacklists need maintenance.
- **Race conditions (TOCTTOU)**: rights checked in one step, action taken in a later step. The old two-step `mkdir` let a user swap in a link to the password file before ownership was transferred; shared temporary directories invite symlink tricks against privileged programs (from the 2nd edition). System-call wrappers in containers assume atomic calls on highly concurrent kernels and can be raced, for example by a path that straddles a page boundary.
- **Odd failures that granted root** (from the 2nd edition): a program-counter overflow into the privilege bit; a `su` that granted root when it could not open the password file because the file table was full. Fail closed.
- **Denial of service** from global limits without per-user limits (one user exhausting the system-wide open-file table) and fixed buffers for connection set-up (SYN floods, fixed by SYN cookies) (from the 2nd edition).
- **Backup and recovery** let users travel in time to regain revoked rights or compose paths into directories always closed to them.
- **Return-oriented programming** defeats non-executable memory and code signing by chaining existing instruction "gadgets" that end in returns; it grew from return-to-libc, and block-oriented programming generates attacks automatically from fuzzing crashes and slips past control-flow integrity.
- **Speculative execution side channels** (Meltdown on Intel's out-of-order execution; Spectre on Intel, AMD, and Arm) let one process read another's memory through cache timing of paths not taken. Heavily optimised CPUs will keep yielding variants, so keep high-value keys in dedicated crypto hardware rather than enclaves.

## User interface failures and the confused deputy

- **Trojan horses**: a game that creates an admin account when run by an admin; a fake `ls` placed in a directory to catch an admin whose search path includes the current directory. This is a **confused deputy**: A acts for B with authority exceeding B's. Keep "." out of privileged search paths, and design so a privileged component never acts on a less privileged caller's say-so without checking the caller's own authority.
- Constant confirmation dialogs trained users to click through, and until 2006 installing anything on Windows required admin rights, so hundreds of millions of people ran as administrator and installed malware on a pop-up's request. Developers insisting on admin rights, out of laziness or to harvest data, made it worse; the pattern is repeating with intrusive mobile app permissions.

## Why so much runs with too much privilege

- **Kernel bloat**: drivers and file systems from many vendors inside the trusted perimeter (from the 2nd edition).
- **Platform economics**: a platform seeking market share courts developers by letting programs run as root, then tightens and customises security (and lock-in) once dominant; the cycle repeats from mainframes to phones (from the 2nd edition).
- Programs that need some privilege (mail delivery to mailboxes) should confine it to a small component; monolithic privileged daemons such as sendmail turned single-mailbox bugs into root compromises. Print spoolers ran as root without need (from the 2nd edition).
- Shared state left world-writable (mail spools, the logged-in users file) because building a proper service was harder; such early design shortcuts are hard to undo (from the 2nd edition).

## Remedies

- Buffer overflows fell from about 90% of vulnerabilities around 2000 to under half by 2008 and lower since, thanks to: **stack canaries**, **data execution prevention**, **address space layout randomisation** (essential against ROP toolkits), and **control-flow integrity** (imprecise, so attackers exploit the gaps).
- Use **static analysis** from the start of a project (added late, it buries teams in alerts). The radical fix is a **memory-safe language** such as Rust instead of C or C++.
- Train every developer in secure coding; adopt **DevSecOps** so patches and incident fixes ship fast and effort goes to the most urgent problems.
- Architecture matters most: clean interfaces evolving under an experienced owner with a long-term stake; **least privilege** for every program; **safe defaults** where the easiest way is the safe way. Dangerous defaults and messy code reflect bad incentives, poor education, and unusable security tools.
- Current note: governments and vendors now push memory-safe languages for new systems code (Rust in Android, the Linux kernel, and Windows components), and sandboxed parsers for untrusted data.

## Environmental creep

- Mechanisms built for one environment fail when it widens. Unix security was meant to contain mistakes among trusted colleagues on one machine; Berkeley extended it to one-management LANs, Internet protocols (telnet, FTP, DNS, SMTP) assumed trusted networks, NFS assumed one firm, and Kerberos, TLS, and SSH were retrofitted as duct tape. Billions of phones running apps from millions of mostly selfish, sometimes malicious authors outran the model again.
- Users are now mostly unskilled but some are capable and hostile; code is not just buggy but malicious; attack tools are point-and-click. Revisit every access-control assumption when the deployment environment changes.

## Related

- `../Cryptography/cryptography.md` — certificates as capabilities, code signing, and keys held in TPMs and enclaves.
- `../Protocols/protocols.md` — authentication protocols such as Kerberos and OAuth that feed access decisions.
- `../DistributedSystems/distributedSystems.md` — naming, revocation, and consistency of access rights across machines.
- `../PsychologyAndUsability/psychologyAndUsability.md` — why users click through prompts and permission dialogs.
- `../../InDepth/MultilevelSecurity/multilevelSecurity.md` — mandatory access control, SELinux, and type enforcement in depth.
- `../../InDepth/InferenceControl/inferenceControl.md` — stateful database controls against learning too much.
- `../../InDepth/BankingAndBookkeeping/bankingAndBookkeeping.md` — dual control and internal controls built on roles.
- `../../InDepth/SideChannels/sideChannels.md` — Spectre, Meltdown, and sensor side channels.
- `../../InDepth/Phones/phones.md` — the mobile ecosystem, app stores, and permissions.
- `../../InDepth/NetworkAttackAndDefence/networkAttackAndDefence.md` — malware types, worms, and network defences.
- `../../PoliticsAndManagement/SecureSystemsDevelopment/secureSystemsDevelopment.md` — DevSecOps and the vulnerability lifecycle.
