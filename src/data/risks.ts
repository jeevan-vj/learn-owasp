export type RiskId = 'a01' | 'a02' | 'a03' | 'a04' | 'a05' | 'a06' | 'a07' | 'a08' | 'a09' | 'a10'

export type Scenario = { title: string; text: string }

export type CodeSample = {
  language: 'ts' | 'sql' | 'json' | 'yaml' | 'shell'
  vulnerable: string
  fixed: string
}

export type Risk = {
  id: RiskId
  code: string
  title: string
  shortTitle: string
  movement: string
  tagline: string
  overview: string[]
  cwes: string[]
  signs: string[]
  prevent: string[]
  scenarios: Scenario[]
  lab: {
    title: string
    attackGoal: string
    defendGoal: string
    hints: string[]
  }
  sample: CodeSample
  source: string
}

const SOURCE = 'https://top10.owasp.org/2025/'

export const RISKS: Risk[] = [
  {
    id: 'a01',
    code: 'A01',
    title: 'Broken Access Control',
    shortTitle: 'Access control',
    movement: 'Stays at #1. SSRF is now part of this category.',
    tagline: 'Users act outside their intended permissions.',
    overview: [
      'Access control decides who can read, change or delete what. When it fails, users see other people’s data, change records they do not own, or run business functions beyond their role.',
      'Every application OWASP tested had some form of broken access control. The check only works when it runs in trusted server-side code, where the attacker cannot change it.',
    ],
    cwes: [
      'CWE-200 Exposure of Sensitive Information to an Unauthorized Actor',
      'CWE-201 Exposure of Sensitive Information Through Sent Data',
      'CWE-918 Server-Side Request Forgery (SSRF)',
      'CWE-352 Cross-Site Request Forgery (CSRF)',
    ],
    signs: [
      'Access is open to anyone instead of denied by default.',
      'Changing a URL parameter, hidden field or API request bypasses the check.',
      'A user can view or edit another account by changing its identifier (IDOR).',
      'POST, PUT and DELETE endpoints have no access checks.',
      'JWTs, cookies or hidden fields can be replayed or tampered with to gain privileges.',
      'CORS lets untrusted origins call the API.',
    ],
    prevent: [
      'Deny by default for everything except public resources.',
      'Build access control once and reuse it across the application.',
      'Enforce record ownership in the model, not only “is the user logged in”.',
      'Disable directory listing and keep .git and backup files out of the web root.',
      'Log access control failures and alert on repeated failures.',
      'Rate limit API and controller access.',
      'Invalidate sessions on the server at logout and keep JWTs short-lived.',
      'Cover access rules in unit and integration tests.',
    ],
    scenarios: [
      {
        title: 'Tampered account parameter',
        text: 'The app reads the account number straight from the acct query parameter. The attacker changes it to someone else’s number and gets their account.',
      },
      {
        title: 'Force browsing',
        text: 'The attacker guesses admin URLs. If a non-admin, or an anonymous user, can load the admin page, that is a flaw.',
      },
      {
        title: 'Front-end only checks',
        text: 'The browser hides the admin page with JavaScript, but the server serves it to anyone. The attacker calls it with curl.',
      },
    ],
    lab: {
      title: 'Online bank: account viewer',
      attackGoal: 'You are logged in as alice (account 1001). Read another customer’s account or the admin page.',
      defendGoal: 'Turn defenses on and try the same requests. The server must enforce ownership and roles.',
      hints: [
        'Edit the URL bar and change acct=1001 to 1002.',
        'Admin pages often have predictable names. Try /app/admin_getappInfo.',
      ],
    },
    sample: {
      language: 'ts',
      vulnerable: `app.get('/app/accountInfo', requireLogin, (req, res) => {
  // trusts whatever account number the browser sends
  const account = db.accounts.find(req.query.acct)
  res.json(account)
})

app.get('/app/admin_getappInfo', requireLogin, (req, res) => {
  // the menu link is hidden for non-admins, so "nobody" can get here
  res.json(adminInfo())
})`,
      fixed: `app.get('/app/accountInfo', requireLogin, (req, res) => {
  const account = db.accounts.find(req.query.acct)
  if (!account || account.ownerId !== req.user.id) {
    audit.warn('access_denied', { user: req.user.id, acct: req.query.acct })
    return res.status(403).json({ error: 'Forbidden' })
  }
  res.json(account)
})

app.get('/app/admin_getappInfo', requireRole('admin'), (req, res) => {
  res.json(adminInfo())
})`,
    },
    source: `${SOURCE}A01_2025-Broken_Access_Control/`,
  },
  {
    id: 'a02',
    code: 'A02',
    title: 'Security Misconfiguration',
    shortTitle: 'Misconfiguration',
    movement: 'Up from #5 in 2021.',
    tagline: 'A system, app or cloud service set up insecurely.',
    overview: [
      'Misconfiguration covers any part of the stack left in an insecure state: default accounts, sample apps, verbose errors, missing security headers, open cloud storage and unsafe XML parsers (XXE).',
      'Every application OWASP tested had some form of misconfiguration. More behavior now lives in configuration, so there is more configuration to get wrong.',
    ],
    cwes: ['CWE-16 Configuration', 'CWE-611 Improper Restriction of XML External Entity Reference (XXE)'],
    signs: [
      'Hardening is missing somewhere in the stack, or cloud permissions are too open.',
      'Unneeded features are enabled: ports, services, pages, accounts, test frameworks.',
      'Default accounts and passwords still work.',
      'Error handling shows stack traces or other detail to users.',
      'Security settings in servers, frameworks and databases are not set to secure values.',
      'The server sends no security headers, or weak ones.',
    ],
    prevent: [
      'Use a repeatable, automated hardening process. Configure dev, QA and production the same way with different credentials.',
      'Ship a minimal platform. Remove unused features, frameworks, docs and samples.',
      'Review configuration as part of patch management, including cloud storage permissions.',
      'Segment the architecture with containers, network segmentation or cloud security groups.',
      'Send security headers to clients.',
      'Verify configuration automatically in every environment.',
      'Intercept excessive error messages centrally as a backup.',
    ],
    scenarios: [
      {
        title: 'Sample apps left in production',
        text: 'The server ships with a sample admin console. The default account was never changed, so the attacker logs in with the default password and takes over.',
      },
      {
        title: 'Directory listing on',
        text: 'The attacker lists directories, downloads compiled classes, decompiles them and finds an access control flaw.',
      },
      {
        title: 'Detailed error messages',
        text: 'Stack traces reach users and reveal component versions that are known to be vulnerable.',
      },
      {
        title: 'Open cloud storage',
        text: 'Storage sharing defaults to public, and sensitive files are readable from the internet.',
      },
    ],
    lab: {
      title: 'Shop API with an admin console',
      attackGoal: 'Find what the server leaks, then log in to the admin console with a vendor default account.',
      defendGoal: 'Turn defenses on: errors are generic, security headers are set and default accounts are removed. Try again.',
      hints: [
        'Send the malformed request and read the error. It names the product and version.',
        'Vendor manuals list default logins. Try admin / admin.',
      ],
    },
    sample: {
      language: 'yaml',
      vulnerable: `# application.yml
server:
  error:
    include-stacktrace: always
    include-message: always
admin-console:
  enabled: true
  users:
    - username: admin
      password: admin      # vendor default
headers: {}                # no security headers`,
      fixed: `# application.yml (generated by the hardening pipeline)
server:
  error:
    include-stacktrace: never
    include-message: never   # users get a reference id only
admin-console:
  enabled: false             # not needed in production
headers:
  Strict-Transport-Security: max-age=63072000; includeSubDomains
  Content-Security-Policy: default-src 'self'
  X-Content-Type-Options: nosniff`,
    },
    source: `${SOURCE}A02_2025-Security_Misconfiguration/`,
  },
  {
    id: 'a03',
    code: 'A03',
    title: 'Software Supply Chain Failures',
    shortTitle: 'Supply chain',
    movement: 'Expanded from A06:2021 Vulnerable and Outdated Components.',
    tagline: 'Compromises in how software is built, distributed or updated.',
    overview: [
      'Supply chain failures are breakdowns or compromises anywhere in building, distributing or updating software: vulnerable or malicious dependencies, build tools, IDE extensions, registries and CI/CD.',
      'Half of the community survey respondents ranked it #1. It has few occurrences in test data but the highest average incidence rate, and the highest average exploit and impact scores from CVEs.',
    ],
    cwes: [
      'CWE-477 Use of Obsolete Function',
      'CWE-1104 Use of Unmaintained Third Party Components',
      'CWE-1329 Reliance on Component That is Not Updateable',
      'CWE-1395 Dependency on Vulnerable Third-Party Component',
    ],
    signs: [
      'You do not track every component version, including transitive dependencies.',
      'Components are vulnerable, unsupported or out of date.',
      'You do not scan for vulnerabilities or subscribe to security bulletins.',
      'Changes to repositories, build systems, IDE extensions and registries are not tracked.',
      'Supply chain systems lack least privilege and separation of duty.',
    ],
    prevent: [
      'Generate and manage a Software Bill of Materials (SBOM) centrally.',
      'Track transitive dependencies, not only direct ones.',
      'Remove unused dependencies, features and files.',
      'Inventory component versions continuously with tools such as OWASP Dependency-Track.',
      'Monitor CVE, NVD and OSV, and subscribe to alerts for your components.',
      'Get components from official sources over secure links, and prefer signed packages.',
      'Choose dependency versions on purpose and upgrade when there is a need.',
    ],
    scenarios: [
      {
        title: 'Compromised vendor update',
        text: 'A trusted vendor ships malware in an update. The 2019 SolarWinds compromise reached about 18,000 organizations.',
      },
      {
        title: 'Conditional payload',
        text: 'The 2025 Bybit theft of $1.5 billion came from wallet software that only misbehaved when the target wallet was in use.',
      },
      {
        title: 'Self-propagating npm worm',
        text: 'Shai-Hulud (2025) seeded malicious package versions whose post-install script stole secrets and used found npm tokens to publish more malicious versions. It reached over 500 package versions.',
      },
    ],
    lab: {
      title: 'CI pipeline installing dependencies',
      attackGoal: 'Play the attacker who stole a maintainer’s token. Publish a malicious patch release, then watch the victim’s CI build install it.',
      defendGoal: 'Turn defenses on: lockfile pinning with integrity hashes, npm ci, install scripts disabled and dependency review. Run the build again.',
      hints: [
        'The victim depends on "^2.4.0", so any 2.x patch you publish is accepted.',
        'Post-install scripts run with the same access as the build, including its secrets.',
      ],
    },
    sample: {
      language: 'yaml',
      vulnerable: `# .github/workflows/build.yml
steps:
  - uses: actions/checkout@v4
  - run: npm install          # resolves ^2.4.0 to the newest 2.x
    env:
      NPM_TOKEN: \${{ secrets.NPM_TOKEN }}   # visible to install scripts
  - run: npm run build`,
      fixed: `# .github/workflows/build.yml
steps:
  - uses: actions/checkout@v4
  - run: npm ci --ignore-scripts   # exact versions + integrity from the lockfile
  - run: npm audit signatures      # verify registry signatures
  - uses: actions/dependency-review-action@v4
  - run: npm run build             # publish token only in the release job`,
    },
    source: `${SOURCE}A03_2025-Software_Supply_Chain_Failures/`,
  },
  {
    id: 'a04',
    code: 'A04',
    title: 'Cryptographic Failures',
    shortTitle: 'Cryptography',
    movement: 'Down from #2 in 2021.',
    tagline: 'Missing, weak or leaked cryptography.',
    overview: [
      'This category covers a lack of cryptography, weak algorithms, leaked keys and weak randomness. It often leads to sensitive data exposure or system compromise.',
      'Encrypt all data in transit, decide what needs encryption at rest, and protect passwords, card numbers, health records and personal data with extra care.',
    ],
    cwes: [
      'CWE-327 Use of a Broken or Risky Cryptographic Algorithm',
      'CWE-331 Insufficient Entropy',
      'CWE-1241 Use of Predictable Algorithm in Random Number Generator',
      'CWE-338 Use of Cryptographically Weak PRNG',
    ],
    signs: [
      'Old or weak algorithms or protocols are in use, by default or in older code.',
      'Default, weak or reused keys, or no key management and rotation.',
      'Crypto keys are checked into source control.',
      'Encryption is not enforced, for example no HSTS.',
      'Passwords are stored with fast or unsalted hashes.',
    ],
    prevent: [
      'Classify data and identify what is sensitive.',
      'Keep the most sensitive keys in a hardware or cloud HSM.',
      'Use well-trusted implementations of standard algorithms.',
      'Do not store sensitive data you do not need.',
      'Encrypt sensitive data at rest.',
      'Use TLS 1.2 or later with forward secrecy, and enforce HTTPS with HSTS.',
      'Disable caching for responses with sensitive data.',
      'Store passwords with a strong, salted, adaptive hash with a work factor.',
    ],
    scenarios: [
      {
        title: 'No enforced TLS',
        text: 'On public Wi-Fi the attacker downgrades HTTPS to HTTP, steals the session cookie and hijacks the session, or changes the recipient of a transfer.',
      },
      {
        title: 'Unsalted password hashes',
        text: 'A file upload flaw leaks the password database. Unsalted hashes fall to precomputed rainbow tables, and fast hashes fall to GPUs even when salted.',
      },
    ],
    lab: {
      title: 'Leaked users table',
      attackGoal: 'A file upload flaw handed you the users table. Crack as many passwords as you can with a common-password list.',
      defendGoal: 'Turn defenses on: passwords use a random salt per user and PBKDF2 with 600,000 iterations. Run the same attack.',
      hints: [
        'Two users share a hash. Without a salt, the same password always gives the same hash.',
        'Fast hashes let you test millions of guesses per second.',
      ],
    },
    sample: {
      language: 'ts',
      vulnerable: `async function hashPassword(password: string) {
  const bytes = new TextEncoder().encode(password)
  const digest = await crypto.subtle.digest('SHA-1', bytes)  // fast, no salt
  return toHex(digest)
}`,
      fixed: `async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))  // unique per user
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000 },
    key, 256,
  )
  return \`pbkdf2-sha256$600000$\${toB64(salt)}$\${toB64(bits)}\`
}`,
    },
    source: `${SOURCE}A04_2025-Cryptographic_Failures/`,
  },
  {
    id: 'a05',
    code: 'A05',
    title: 'Injection',
    shortTitle: 'Injection',
    movement: 'Down from #3 in 2021.',
    tagline: 'Untrusted input runs as part of a command or query.',
    overview: [
      'Injection happens when user input reaches an interpreter, such as a database, browser or shell, and the interpreter runs part of that input as code.',
      'It has the most CVEs of any category. It ranges from cross-site scripting (frequent, lower impact) to SQL injection (less frequent, high impact).',
    ],
    cwes: [
      "CWE-79 Improper Neutralization of Input During Web Page Generation ('Cross-site Scripting')",
      "CWE-89 Improper Neutralization of Special Elements used in an SQL Command ('SQL Injection')",
    ],
    signs: [
      'User input is not validated, filtered or sanitized.',
      'Dynamic queries or non-parameterized calls go straight to the interpreter.',
      'Unsanitized data is used in ORM search parameters.',
      'Hostile data is concatenated into SQL, commands or stored procedures.',
    ],
    prevent: [
      'Keep data separate from commands and queries.',
      'Prefer a safe API with a parameterized interface, or an ORM.',
      'Remember that stored procedures can still be injectable if they concatenate input or use EXECUTE IMMEDIATE / exec().',
      'Use positive server-side input validation as an extra layer, not the only defense.',
      'Escape special characters for any remaining dynamic queries. Table and column names cannot be escaped.',
    ],
    scenarios: [
      {
        title: 'SQL injection',
        text: "The app builds SELECT * FROM accounts WHERE custID='…' from the id parameter. Sending ' OR '1'='1 returns every account.",
      },
      {
        title: 'ORM query still injectable',
        text: "Concatenating input into HQL is no safer. ' OR custID IS NOT NULL OR custID=' returns all accounts.",
      },
      {
        title: 'OS command injection',
        text: 'The app runs "nslookup " + domain. Sending example.com; cat /etc/passwd runs a second command.',
      },
    ],
    lab: {
      title: 'Account lookup',
      attackGoal: 'You may only look up your own customer ID, alice. Make the query return other customers’ rows.',
      defendGoal: 'Turn defenses on: the query is parameterized. Send the same payloads.',
      hints: [
        "Close the string with a quote, then add a condition that is always true: ' OR '1'='1",
        'Watch the built query change as you type.',
      ],
    },
    sample: {
      language: 'ts',
      vulnerable: `app.get('/app/accountView', (req, res) => {
  const query =
    "SELECT * FROM accounts WHERE custID='" + req.query.id + "'"
  res.json(db.query(query))
})`,
      fixed: `app.get('/app/accountView', (req, res) => {
  const rows = db.query(
    'SELECT * FROM accounts WHERE custID = ?',
    [req.query.id],          // sent as data, never parsed as SQL
  )
  res.json(rows)
})`,
    },
    source: `${SOURCE}A05_2025-Injection/`,
  },
  {
    id: 'a06',
    code: 'A06',
    title: 'Insecure Design',
    shortTitle: 'Insecure design',
    movement: 'Down from #4 in 2021.',
    tagline: 'Security controls that were never designed in.',
    overview: [
      'Insecure design means a missing or ineffective control design, including flaws in business logic. A perfect implementation cannot fix it, because the control was never created.',
      'It is different from an implementation defect. The fix happens before code: requirements, threat modeling, secure design patterns and reference architectures.',
    ],
    cwes: [
      'CWE-256 Unprotected Storage of Credentials',
      'CWE-269 Improper Privilege Management',
      'CWE-434 Unrestricted Upload of File with Dangerous Type',
      'CWE-501 Trust Boundary Violation',
      'CWE-522 Insufficiently Protected Credentials',
    ],
    signs: [
      'No business risk profiling, so nobody decided how much security the system needs.',
      'Unwanted or unexpected state changes were never defined.',
      'Business limits exist only in the UI or per request.',
      'Identity recovery relies on questions and answers.',
    ],
    prevent: [
      'Run a secure development lifecycle with AppSec professionals.',
      'Keep a library of secure design patterns or paved-road components.',
      'Threat model authentication, access control, business logic and key flows.',
      'Put security language and controls into user stories.',
      'Add plausibility checks at every tier, from frontend to backend.',
      'Write tests for use cases and misuse cases.',
      'Segregate tiers and tenants by design.',
    ],
    scenarios: [
      {
        title: 'Questions and answers',
        text: 'Credential recovery that uses security questions is prohibited by NIST 800-63b and the OWASP ASVS. More than one person can know the answers.',
      },
      {
        title: 'Group booking abuse',
        text: 'A cinema allows up to fifteen attendees before a deposit. Attackers book six hundred seats across all cinemas in a few requests.',
      },
      {
        title: 'Scalper bots',
        text: 'Bots buy high-end video cards the second they appear. Anti-bot design and domain rules can reject purchases made within seconds of availability.',
      },
    ],
    lab: {
      title: 'Cinema group booking',
      attackGoal: 'Groups of up to 15 need no deposit. Hold more than 60 seats for tonight’s showing without paying anything.',
      defendGoal: 'Turn defenses on: the limit applies per customer per showing, with a request rate limit. Run the script again.',
      hints: [
        'The 15-seat check runs per request. Nothing stops you sending many requests.',
        'Use the script slider to repeat the booking request.',
      ],
    },
    sample: {
      language: 'ts',
      vulnerable: `function createBooking(customer: Customer, showing: Showing, seats: number) {
  if (seats > 15) throw new DepositRequired()   // checked per request only
  return showing.hold(customer, seats)
}`,
      fixed: `function createBooking(customer: Customer, showing: Showing, seats: number) {
  rateLimit.check(customer.id, { max: 3, perMinutes: 10 })
  const alreadyHeld = showing.heldBy(customer)
  if (alreadyHeld + seats > 15 && !customer.depositPaid(showing)) {
    throw new DepositRequired()                 // business rule in the domain model
  }
  return showing.hold(customer, seats)
}`,
    },
    source: `${SOURCE}A06_2025-Insecure_Design/`,
  },
  {
    id: 'a07',
    code: 'A07',
    title: 'Authentication Failures',
    shortTitle: 'Authentication',
    movement: 'Stays at #7. Previously “Identification and Authentication Failures”.',
    tagline: 'The system accepts an attacker as a legitimate user.',
    overview: [
      'Authentication fails when an attacker can trick the system into recognizing them as a valid user: credential stuffing, brute force, default or breached passwords, weak recovery, missing MFA and poor session handling.',
      'Standard frameworks help, but passwords as the only factor remain the main cause of successful authentication attacks.',
    ],
    cwes: [
      'CWE-259 Use of Hard-coded Password',
      'CWE-287 Improper Authentication',
      'CWE-297 Improper Validation of Certificate with Host Mismatch',
      'CWE-384 Session Fixation',
      'CWE-798 Use of Hard-coded Credentials',
    ],
    signs: [
      'Credential stuffing and password spraying are not blocked.',
      'Brute force and scripted attacks are not throttled.',
      'Default, weak or known-breached passwords are accepted.',
      'Recovery uses knowledge-based answers.',
      'MFA is missing, or has weak fallbacks.',
      'Session IDs appear in URLs, or are not invalidated at logout.',
    ],
    prevent: [
      'Enforce multi-factor authentication where possible.',
      'Encourage password managers.',
      'Never ship default credentials.',
      'Check new passwords against the worst-passwords list and known breached credentials.',
      'Follow NIST 800-63b for password rules. Do not force rotation unless you suspect a breach.',
      'Use the same message for every login and recovery outcome to stop account enumeration.',
      'Limit or progressively delay failed logins, and alert on stuffing and brute force.',
    ],
    scenarios: [
      {
        title: 'Hybrid credential stuffing',
        text: 'Attackers take breached passwords and increment them: Winter2025 becomes Winter2026, ILoveMyDog6 becomes ILoveMyDog7.',
      },
      {
        title: 'Passwords as the only factor',
        text: 'Rotation and complexity rules push users toward reused, weak passwords. NIST 800-63 recommends stopping them and enforcing MFA.',
      },
      {
        title: 'Session not timed out',
        text: 'A user closes the tab on a public computer instead of logging out. The next person opens the browser and is still logged in.',
      },
    ],
    lab: {
      title: 'ShopNow sign-in',
      attackGoal: 'You have a breach dump from another site. Run the hybrid stuffing script and take over at least one ShopNow account.',
      defendGoal: 'Turn defenses on: generic errors, progressive throttling and MFA. Run the script again.',
      hints: [
        'Different errors for "unknown user" and "wrong password" tell you which accounts exist.',
        'People bump the number in an old password by one.',
      ],
    },
    sample: {
      language: 'ts',
      vulnerable: `app.post('/login', async (req, res) => {
  const user = await users.find(req.body.username)
  if (!user) return res.status(401).send('Unknown user')
  if (!(await verify(user, req.body.password))) {
    return res.status(401).send('Wrong password')
  }
  startSession(res, user)
})`,
      fixed: `app.post('/login', throttle.progressive({ perAccount: 5, perIp: 20 }), async (req, res) => {
  const user = await users.find(req.body.username)
  const ok = user && (await verify(user, req.body.password))
  if (!ok) {
    audit.warn('auth.failure', { username: req.body.username, ip: req.ip })
    return res.status(401).send('Invalid username or password.')
  }
  return requireMfa(res, user)     // a password alone never starts a session
})`,
    },
    source: `${SOURCE}A07_2025-Authentication_Failures/`,
  },
  {
    id: 'a08',
    code: 'A08',
    title: 'Software or Data Integrity Failures',
    shortTitle: 'Integrity',
    movement: 'Stays at #8.',
    tagline: 'Untrusted code or data treated as trusted.',
    overview: [
      'Integrity failures happen when code or data is trusted without verifying it: plugins from untrusted CDNs, unsigned updates, CI/CD that pulls unverified artifacts, and serialized data the client can see and change.',
      'It sits at a lower level than supply chain failures and focuses on trust boundaries and verification.',
    ],
    cwes: [
      'CWE-502 Deserialization of Untrusted Data',
      'CWE-829 Inclusion of Functionality from Untrusted Control Sphere',
      'CWE-915 Improperly Controlled Modification of Dynamically-Determined Object Attributes',
    ],
    signs: [
      'Plugins, libraries or modules come from untrusted sources or CDNs.',
      'CI/CD consumes artifacts without checking signatures.',
      'Auto-update installs updates without integrity verification.',
      'The server accepts serialized objects from the client without an integrity check.',
    ],
    prevent: [
      'Verify software and data with digital signatures or similar.',
      'Consume dependencies only from trusted repositories, or an internal vetted one.',
      'Review code and configuration changes.',
      'Segregate and lock down CI/CD.',
      'Do not accept unsigned or unencrypted serialized data from untrusted clients.',
    ],
    scenarios: [
      {
        title: 'Support site on your domain',
        text: 'support.myCompany.com points at a provider. Every auth cookie for myCompany.com is now sent to that provider’s infrastructure.',
      },
      {
        title: 'Unsigned firmware',
        text: 'Routers and set-top boxes accept updates without signature checks, and often have no way to fix that except a future version.',
      },
      {
        title: 'Package from a random website',
        text: 'A developer downloads an unsigned package from a website instead of the registry. It contains malicious code.',
      },
      {
        title: 'Insecure deserialization',
        text: 'Microservices pass serialized user state back and forth. An attacker spots the format and sends a crafted object.',
      },
    ],
    lab: {
      title: 'Session cookie editor',
      attackGoal: 'The shop keeps your role in a cookie. Edit it to become an admin.',
      defendGoal: 'Turn defenses on: the cookie carries an HMAC-SHA256 signature. Try the same edit.',
      hints: ['Change "role": "customer" to "role": "admin" and save the cookie.'],
    },
    sample: {
      language: 'ts',
      vulnerable: `function readSession(cookie: string) {
  return JSON.parse(atob(cookie))      // whatever the client sends
}`,
      fixed: `async function readSession(cookie: string) {
  const [payload, signature] = cookie.split('.')
  const valid = await crypto.subtle.verify(
    'HMAC', serverKey, fromB64(signature), encode(payload),
  )
  if (!valid) throw new Unauthorized('Session tampered')
  return JSON.parse(atob(payload))
}`,
    },
    source: `${SOURCE}A08_2025-Software_or_Data_Integrity_Failures/`,
  },
  {
    id: 'a09',
    code: 'A09',
    title: 'Security Logging and Alerting Failures',
    shortTitle: 'Logging & alerting',
    movement: 'Stays at #9. Previously “Security Logging and Monitoring Failures”.',
    tagline: 'Attacks happen and nobody finds out.',
    overview: [
      'Without logging you cannot detect a breach, and without alerting you cannot respond in time. Great logging with no alerting has little value.',
      'It is hard to test for and under-represented in CVE data, so it was voted onto the list by the community survey.',
    ],
    cwes: [
      'CWE-117 Improper Output Neutralization for Logs',
      'CWE-532 Insertion of Sensitive Information into Log File',
      'CWE-778 Insufficient Logging',
    ],
    signs: [
      'Logins, failed logins and high-value transactions are not logged, or only successes are.',
      'Warnings and errors produce unclear messages, or none.',
      'Logs are not protected from tampering, or stored only locally.',
      'There are no alert thresholds or escalation, and alerts go unread.',
      'Pen tests and DAST scans do not trigger alerts.',
      'Logs contain sensitive data, or user input that can forge entries.',
    ],
    prevent: [
      'Log login, access control and input validation failures with enough user context for forensics.',
      'Log every security control, whether it succeeds or fails.',
      'Use a format log management tools can consume.',
      'Encode log data to prevent injection into logs and monitoring.',
      'Keep audit trails tamper-evident, for example append-only tables.',
      'Alert on suspicious behavior and have playbooks for the SOC.',
      'Add honeytokens as traps for attackers.',
    ],
    scenarios: [
      {
        title: 'Seven years undetected',
        text: 'A children’s health plan provider had no logging or monitoring. An outside party reported that records of more than 3.5 million children had been accessed and modified, possibly since 2013.',
      },
      {
        title: 'Breach at a cloud provider',
        text: 'A major Indian airline lost ten years of passenger data, including passports and cards, through its hosting provider, which told them after some time.',
      },
      {
        title: 'Payment skimming',
        text: 'A European airline lost more than 400,000 payment records and was fined 20 million pounds under GDPR.',
      },
    ],
    lab: {
      title: 'Login service and SOC console',
      attackGoal: 'Brute force the login without raising an alert, or forge a fake log entry through the username field.',
      defendGoal: 'Turn defenses on: failures are logged and encoded, passwords are redacted and alerts fire. Repeat the attack.',
      hints: [
        'The username goes into the log line as-is. A newline starts a new entry.',
        'Check what the log records about each password.',
      ],
    },
    sample: {
      language: 'ts',
      vulnerable: `function onLogin(username: string, password: string, ok: boolean) {
  log.debug(\`login attempt user=\${username} pass=\${password}\`)
  if (ok) log.info(\`login success user=\${username}\`)
  // failures: nothing to see here
}`,
      fixed: `function onLogin(username: string, ip: string, ok: boolean) {
  const user = JSON.stringify(username)       // newlines become \\n
  if (ok) return log.info('auth.success', { user, ip })
  log.warn('auth.failure', { user, ip })      // never log the password
  if (failures.countLastMinute(ip) >= 5) {
    alerts.raise('Possible brute force', { ip })
  }
}`,
    },
    source: `${SOURCE}A09_2025-Security_Logging_and_Alerting_Failures/`,
  },
  {
    id: 'a10',
    code: 'A10',
    title: 'Mishandling of Exceptional Conditions',
    shortTitle: 'Exceptional conditions',
    movement: 'New in 2025.',
    tagline: 'Errors, timeouts and edge cases that leave the system in an unsafe state.',
    overview: [
      'Programs mishandle exceptional conditions when they fail to prevent, detect or respond to unusual situations. The result is crashes, unexpected behavior and vulnerabilities such as failing open, leaking errors or corrupting state.',
      'Any time an application is unsure of its next instruction, an exceptional condition has been mishandled.',
    ],
    cwes: [
      'CWE-209 Generation of Error Message Containing Sensitive Information',
      'CWE-234 Failure to Handle Missing Parameter',
      'CWE-274 Improper Handling of Insufficient Privileges',
      'CWE-476 NULL Pointer Dereference',
      "CWE-636 Not Failing Securely ('Failing Open')",
    ],
    signs: [
      'Input validation is missing or incomplete.',
      'Errors are handled late and at a high level instead of where they occur.',
      'Exceptions are inconsistent, swallowed or not handled at all.',
      'A failed security check defaults to allow.',
      'Multi-step transactions are not rolled back on failure.',
    ],
    prevent: [
      'Catch errors where they occur and handle them meaningfully.',
      'Show the user an understandable error, log the event and alert when justified.',
      'Keep a global exception handler for anything missed.',
      'Fail closed: roll back every part of a transaction and start again.',
      'Add rate limiting, resource quotas and throttling.',
      'Watch for repeated errors that suggest an ongoing attack.',
    ],
    scenarios: [
      {
        title: 'Resource exhaustion',
        text: 'Upload errors are caught but resources are never released. Each failure locks more until nothing is left.',
      },
      {
        title: 'Errors as reconnaissance',
        text: 'Full database errors reach the user. The attacker forces errors to refine a SQL injection attack.',
      },
      {
        title: 'Interrupted transaction',
        text: 'Debit, credit, log. If a network failure mid-way is not rolled back, the attacker can drain the account or race to send money more than once.',
      },
    ],
    lab: {
      title: 'Money transfer service',
      attackGoal: 'Break the transfer: make the fraud check time out so a flagged transfer goes through, or cut the connection mid-way so the books no longer balance.',
      defendGoal: 'Turn defenses on: the service fails closed, runs the steps in one transaction and uses an idempotency key. Repeat the chaos.',
      hints: [
        'Transfers over $500 are flagged by the fraud check. What happens when it does not answer?',
        'Drop the connection after the credit step. The client retries automatically.',
      ],
    },
    sample: {
      language: 'ts',
      vulnerable: `async function transfer(from: Account, to: Account, amount: number) {
  let allowed = true
  try {
    allowed = await fraud.check(from, amount)
  } catch {
    // fraud service is flaky, don't block customers
  }
  if (!allowed) throw new Declined()
  await from.debit(amount)
  await to.credit(amount)        // a dropped connection here leaves half a transfer
  await ledger.record(from, to, amount)
}`,
      fixed: `async function transfer(from: Account, to: Account, amount: number, key: string) {
  if (await ledger.has(key)) return ledger.get(key)       // idempotent retries
  const allowed = await fraud.check(from, amount).catch(() => false)  // fail closed
  if (!allowed) throw new Declined('Transfer declined, try again later')
  return db.transaction(async (tx) => {                   // all or nothing
    await tx.debit(from, amount)
    await tx.credit(to, amount)
    return tx.record({ key, from, to, amount })
  })
}`,
    },
    source: `${SOURCE}A10_2025-Mishandling_of_Exceptional_Conditions/`,
  },
]

export const RISK_BY_ID = Object.fromEntries(RISKS.map((risk) => [risk.id, risk])) as Record<RiskId, Risk>

export function isRiskId(value: string): value is RiskId {
  return value in RISK_BY_ID
}
