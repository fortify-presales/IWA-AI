# Deliberately Outdated Dependencies

This application intentionally uses outdated packages with known vulnerabilities for Fortify Software Composition Analysis (SCA) scanning demonstrations. **Do NOT update these packages.**

| Package | Version | CVE / Advisory | Reason for keeping |
|---------|---------|-----------------|-------------------|
| `axios` | 0.21.1 | CVE-2025-27152 (SSRF and credential leakage) | Demonstrates SCA finding |
| `lodash` | 4.17.15 | CVE-2021-23337 (command injection) | Demonstrates SCA finding |
| `minimist` | 1.2.0 | CVE-2021-44906 (prototype pollution) | Kept pinned; not reported by the latest SCA scan, so not cataloged |
| `node-serialize` | 0.0.4 | CVE-2017-5941 (RCE via deserialization) | Required for insecure deserialization vuln |
| `handlebars` | 4.0.11 | CVE-2019-19919 (template injection) | Demonstrates SCA finding |
| `jsonwebtoken` | 8.5.1 | CVE-2022-23540 (signature validation bypass) | Demonstrates SCA finding |
| `xml2js` | 0.4.19 | CVE-2023-0842 (prototype pollution) | Demonstrates SCA finding |
| `mongo-express` | 0.49.0 | CVE-2019-10758 (RCE via eval / CISA KEV) | Demonstrates SCA CISA KEV finding |
| `save-dev` | 0.0.1-security | MAL-2025-32741 (malware) | Demonstrates SCA malware finding |
| `libxmljs2` | 0.35.0 | CVE-2024-34394 (type confusion in XML parsing) | Directly used by the XXE upload; demonstrates SCA finding |
| `adm-zip` | 0.6.0 | CVE-2026-76845 (symlink-following file overwrite) | Directly used by the admin backup upload; demonstrates SCA finding |
| `multer` | 1.4.5-lts.2 | CVE-2025-47944 (denial of service) | Directly used by multipart upload routes; demonstrates SCA finding |
| `nodemailer` | 6.10.1 | CVE-2026-121424 (address parsing / misdelivery) | Directly used by `EmailService`; demonstrates SCA finding |

# INSECURE: Vulnerable dependencies intentionally pinned (CWE-1035)
# Purpose: Demonstrates SCA/Debricked findings for known-vulnerable packages
# Fix: Update to latest patched versions; implement automated dependency scanning in CI
