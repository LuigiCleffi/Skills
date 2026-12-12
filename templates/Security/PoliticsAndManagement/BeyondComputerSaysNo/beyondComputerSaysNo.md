---
name: security-beyond-computer-says-no
description: "The closing perspective on security engineering as a systems discipline: dependability under malice, error and coercion; human, institutional and economic factors; and the three open problems of social complexity, long-term sustainability, and security as an exercise of power, based on Chapter 29 (Beyond 'Computer Says No') of Ross Anderson's Security Engineering (3rd edition, 2020), with material from the 1st and 2nd editions. Use when framing a security strategy or architecture review, deciding what a security function should optimise for, weighing who gains and who loses from a control, or when the user mentions security philosophy, systems thinking, computer says no, the role of the security engineer, governance, or long-term maintenance."
---

# Beyond 'Computer Says No'

Security engineering is about making systems predictably dependable in the face of malice, error, mischance and coercion, for real people at real scale. Think as a systems engineer, not as a specialist defending one island: understand the people, institutions and incentives around a system as well as its technology, ask who gains and who loses each time the system refuses someone, plan to maintain it for as long as it is used, and take part in the public debate about how technology exercises power.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons and the cases behind these rules: read only the ones the task needs.

### Rules

- **Review each design as a whole system**, covering the people, institutions, and incentives around it as well as its technology, not from one speciality alone.
- **Design for error, mischance, and coercion** as well as deliberate attack, since attacks have moved from the technology to the people using it.
- **Align who guards a system with who bears the cost of its failure**, and expect trouble wherever the two differ.
- **Make conflicting stakeholder goals explicit**, such as accountability against deniability, instead of claiming one design satisfies everyone.
- **Ask who gains and who loses each time the system refuses someone**, and give refused people an appeal or a human to escalate to.
- **Plan the support period, update path, and end of life** as part of the design, with a named owner for maintenance after launch.
- **Keep complexity down and treat any claim of absolute protection as false**, describing what a mechanism makes harder rather than impossible.

### Red flags

- A design reviewed only from one speciality's point of view.
- A claim that a mechanism makes an attack impossible.
- A control whose costs fall on people who had no say in it, or a refusal path with no appeal or human escalation.
- No owner for maintaining the system after launch, or no stated support period.
- Security goals that ignore conflicting interests among the system's stakeholders.
- Security arguments that hide a transfer of power or liability.

## From archipelago to discipline

- Security used to be separate, mutually suspicious specialities: cryptologists, operating-system protection, alarm makers, banknote ink chemists. Each assumed the world ended at its shore. Specialists who cannot look beyond their own mechanism are now of little use.
- Every component designer needs a systems perspective, so the component integrates into real products and services. Because those are used by real people at global scale, the field now draws on the humanities and social sciences too.
- The old certainties all failed (from the 1st and 2nd editions): unbreakable ciphers, unprobeable smartcards, unforgeable holograms, infallible ATMs, multilevel security as a universal answer, and honest, competent government-licensed evaluations. Treat any claim of absolute protection as a red flag.
- Confidentiality, integrity and availability used to be the slogan; in many applications the order has reversed, and goals such as privacy, safety and accountability are more subtle and closer to the application (from the 2nd edition).
- Goals conflict: one party wants accountability where another wants deniability. Make the conflict explicit instead of pretending one design pleases both.

## What the discipline learned

- Many persistent failures are incentive failures: if one party guards a system while another bears the cost of failure, expect trouble. This gave rise to security economics.
- Many failures are usability failures, which drove research into security psychology.
- Attacks have moved from hard technology to the people who use it, so systems must tolerate error, mischance and coercion as well as deliberate attack.
- Complexity is the real enemy (from the 2nd edition). Better tools let builders climb higher before they fall; a share of big projects still fail, only the failures are bigger. The insider-outsider boundary has dissolved; systems now evolve without end instead of being built once; transient employment has erased the corporate memory that once stopped old frauds recurring; and economics keeps pushing insecure products to market and liability onto others.
- The result is that protecting information is an engineering discipline, not a science: a large, growing and partly heuristic body of knowledge applied to systems under constant change.

## Three open problems

### Complexity: from technical to social

- Seventy years of tools tame technical complexity; the hard limit now is social complexity. Cars drive themselves on motorways but not in cluttered streets full of unpredictable people. Names can be stripped from data, but social structure still shows through.
- Coercive automation has limits: refusing customers mechanically is a quick way to lose them. Design for many interacting humans, not just one human facing one machine. Give people a way to be heard when the system refuses them.

### Sustainability

- Software in durable goods (cars, pacemakers, substations) may need maintenance for twenty to forty years, and we do not yet know how to do that well. Without it, automation harms the planet: "smart" devices often just mean devices thrown away sooner.
- Plan the support period, update path and end of life as part of the design.

### Politics: security as power

- Security is a relationship, not a quantity sprinkled on a system. Each refusal by a system distributes power: does the user get privacy or the advertiser get access? How does money become political power through these systems?
- Cybercrime stayed roughly stable through a decade of complete technological change, which suggests its drivers are not mainly technical.
- Dominant platforms now set policy on political speech, contact tracing and face recognition. Engineers should read political science as well as economics and psychology; the hardest problems of the coming decade may be governance.
- Public goods such as a dependable Internet or low cybercrime need collective action across borders.

## The engineer's role

- Keep up continuously: new attacks, new tools, law and policy (from the 1st and 2nd editions).
- Master the core: cryptology, access control, information flow, networking, signal detection; and enough management to understand accounts, finance and the client's business processes.
- The most valuable skill is helping a system evolve with changing business needs, and explaining security to business people rather than only to other engineers. Experience matters.
- Resist fearmongering and the security-industrial complex; spread knowledge of what works and what does not. Societies learn and adapt through democracy, so engage in policy debates. The more engineers do, the faster societies adapt to complexity, sustainability and concentrated power.

## Related

- `../SurveillanceOrPrivacy/surveillanceOrPrivacy.md` — surveillance, censorship, privacy law and the politics of fear.
- `../SecureSystemsDevelopment/secureSystemsDevelopment.md` — managing teams and organisations that build secure systems.
- `../AssuranceAndSustainability/assuranceAndSustainability.md` — assurance as a dynamic process and long-term software maintenance.
- `../../Fundamentals/WhatIsSecurityEngineering/whatIsSecurityEngineering.md` — the incentives, policy, mechanism and assurance framework this chapter returns to.
- `../../Fundamentals/Economics/economics.md` — incentive failures behind persistent insecurity.
- `../../Fundamentals/PsychologyAndUsability/psychologyAndUsability.md` — the human side of failure.
