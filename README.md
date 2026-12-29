# `en16931-cli` — European EN 16931 E-Invoice & PDF/A-3b CLI + Node.js SDK

[![npm version](https://img.shields.io/npm/v/en16931-cli?color=cb3837&logo=npm)](https://www.npmjs.com/package/en16931-cli)
[![CLI Smoke Test](https://github.com/francis-lhj1994/en16931-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/francis-lhj1994/en16931-cli/actions/workflows/ci.yml)
[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)
[![Zero Data Retention](https://img.shields.io/badge/GDPR-Zero_Data_Retention-059669)](https://levelpdf.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

> [!TIP]
> **Need a Zero-Install Visual Browser UI (0 Bytes Uploaded · 100% Local Browser RAM · No Login)?**
> - **[Launch LevelPDF.com Browser Studio (39 Free Local PDF & EN 16931 Tools) →](https://levelpdf.com)**
> - **[Convert Single or Bulk (1–500) Peppol / XRechnung XMLs to A4 PDF (.ZIP) →](https://levelpdf.com/en/bulk-peppol-xrechnung-xml-to-pdf-batch-validator)** · **[Plain PDF → Peppol UBL / ZUGFeRD 2.4 →](https://levelpdf.com/en/pdf-to-factur-x-zugferd)**
> - **[Download 23 SHA-256-Pinned XRechnung, ZUGFeRD PDF/A-3b, Peppol & SEPA Test Vectors (.ZIP) →](https://levelpdf.com/en/xrechnung-zugferd-peppol-sample-xml-pdf-download)**
> - **Instant Live Previews:** [🇩🇪 XRechnung 3.0 + Skonto](https://levelpdf.com/de/xrechnung-zugferd-anzeigen?sample=xrechnung-3-skonto-ubl) · [🇧🇪 Peppol 0208 → PDF](https://levelpdf.com/nl/peppol-ubl-naar-pdf?sample=peppol-be-0208-ubl) · [🚫 Forbidden `R008` Empty-Tag Fail](https://levelpdf.com/en/en16931-xml-validator?sample=negative-forbidden-peppol-r008-empty) · [🧪 Fix `BR-CO-15` Error](https://levelpdf.com/en/en16931-xml-validator?sample=negative-broken-br-co-15-cii)

Zero-dependency **Command-Line Interface (CLI)** and **Node.js 18+ ESM SDK** for **European `EN 16931` electronic invoicing** (**German `XRechnung 3.0`**, **French `Factur-X 1.07 ISO 19005-3 PDF/A-3b`**, **`ZUGFeRD 2.4`**, **Belgian `Peppol BIS Billing 3.0`**, **Polish `KSeF FA(3)`**, **Italian `FatturaPA 1.2.2 (SdI)`**, and **Spanish `Facturae 3.2.2 (FACe / VeriFactu)`**), powered by **[LevelPDF.com](https://levelpdf.com)** (zero data retention, no API key required).

---

## Instant CLI Usage (`npx` — Zero Install)

```bash
# 1a. Validate in GoBD Strict Audit Mode (zero silent mutation; exits non-zero on any of 63 Schematron/CIUS rules)
npx -y en16931-cli validate invoice.xml --strict

# 1b. Validate & Auto-Fix (prints recorded GoBD Before -> After BT-* repair diffs + clickable browser PDF preview link)
npx -y en16931-cli validate invoice.xml --fix

# 2. Convert between XRechnung 3.0 UBL, Peppol BIS 3.0, Factur-X CII, or ISO 19005-3 PDF/A-3b
npx -y en16931-cli convert invoice.xml --to pdfa3 --out invoice-pdfa3b.pdf

# 3. Verify EU VAT IDs, National Enterprise IDs (SIRET, KBO 0208, NIP, Partita IVA, NIF/CIF) & Peppol EAS Endpoints
npx -y en16931-cli vat BE0403170701

# 4. Compute German B2G Leitweg-ID Check Digits (ISO 7064 Mod 97-10, 100% offline)
npx -y en16931-cli leitweg 04011000 1234512345

# 5. Verify SEPA Bank IBAN Checksum (ISO 13616 Mod-97, 100% offline)
npx -y en16931-cli iban DE89370400440532013000

# 6. Generate or Verify ISO 11649 Structured Creditor References (RF / SCOR for SEPA pain.001, 100% offline)
npx -y en16931-cli rf 539007547034

# 7. Generate a 100% Schematron-Valid EN 16931 TypeCode 381 Credit Note / Stornorechnung (BT-25 & BT-26 auto-linked)
npx -y en16931-cli credit-note invoice.xml --out credit-note-381.xml

# 8. Aggregate Statutory EU VAT Return Boxes (UStVA / CA3 / BTW / ZM) & GoBD GDPdU SHA-256 Manifest
npx -y en16931-cli vat-summary inv1.xml inv2.xml credit-note-381.xml --jurisdiction DE_USTVA

# 9. Verify SEPA Direct Debit Creditor Identifier / Gläubiger-ID / ICS (BT-90 EPC058-16 Mod 97-10, 100% offline)
npx -y en16931-cli creditor-id DE98ZZZ09999999999

# 10. Format KoSIT BR-DE-18 Structured #SKONTO# Line (with mandatory trailing newline) & Calculate Offline EU 2011/7/EU Late-Payment Interest
npx -y en16931-cli skonto 14 2
npx -y en16931-cli dunning 5712 50 --jurisdiction DE
```

---

## Free Zero-Upload Browser Tools & AI Ecosystem

- **[LevelPDF.com Studio (39 Free Local Browser Tools · 1,548 Localized Pages)](https://levelpdf.com)**
- **[EU 2011/7/EU Statutory B2B Late-Payment Interest (§ 288 BGB / L441-10 + €40) & 3-Stage Dunning PDF + SEPA QR](https://levelpdf.com/en/eu-late-payment-interest-dunning-notice-pdf-sepa-qr-generator)** · **[Verzugszinsenrechner & Mahnung PDF (DE)](https://levelpdf.com/de/verzugszinsenrechner-b2b-mahnung-pdf-girocode-generator)**
- **[ISO 20022 SEPA Direct Debit pain.008 (CORE & B2B) Batch XML, Creditor ID Verifier & Mandate PDF](https://levelpdf.com/en/sepa-direct-debit-pain008-xml-mandate-generator)** · **[SEPA-Lastschrift pain.008 & Gläubiger-ID (DE)](https://levelpdf.com/de/sepa-lastschrift-pain008-xml-mandat-generator)**
- **[EU VAT Return Calculator (UStVA / CA3 / BTW / ZM) & GoBD GDPdU SHA-256 Audit ZIP Packager](https://levelpdf.com/en/eu-vat-return-ustva-ca3-gobd-audit-zip-archive)** · **[UStVA & GoBD-Prüfarchiv (DE)](https://levelpdf.com/de/e-rechnung-ustva-zm-rechner-gobd-gdpdu-archiv-zip)**
- **[1-Click EN 16931 Credit Note (381) / Stornorechnung / Facture d’Avoir Generator](https://levelpdf.com/en/einvoice-credit-note-381-cancellation-generator)** · **[E-Rechnung Stornorechnung & Gutschrift (DE)](https://levelpdf.com/de/e-rechnung-stornorechnung-gutschrift-381-erstellen)**
- **[ISO 20022 camt.053 Bank Statement XML to Excel/DATEV CSV & E-Invoice Reconciler](https://levelpdf.com/en/camt053-bank-statement-xml-to-excel-csv-einvoice-reconciler)** · **[camt.053 Kontoauszug XML Rechnungsabgleich (DE)](https://levelpdf.com/de/camt053-kontoauszug-xml-in-excel-datev-csv-rechnungsabgleich)**
- **[Bulk E-Invoice XML to SEPA pain.001 Bank Batch XML (ISO 20022)](https://levelpdf.com/en/einvoice-xml-to-sepa-pain001-bank-batch-xml)** · **[SEPA-Sammelüberweisung pain.001 (DE)](https://levelpdf.com/de/xrechnung-zugferd-in-sepa-sammelueberweisung-pain001-xml)** · **[Virement SEPA Groupé pain.001 (FR)](https://levelpdf.com/fr/convertir-factur-x-xml-en-virement-sepa-pain001-xml)**
- **[E-Invoice XML to DATEV Buchungsstapel (EXTF) & French FEC CSV](https://levelpdf.com/en/einvoice-xml-to-datev-extf-fec-accounting-csv)** · **[XRechnung in DATEV EXTF (DE)](https://levelpdf.com/de/xrechnung-zugferd-in-datev-buchungsstapel-extf-csv)** · **[Factur-X vers FEC DGFiP (FR)](https://levelpdf.com/fr/convertir-factur-x-xml-en-fec-comptable-csv)**
- **[Free Visual E-Invoice Generator (No Signup)](https://levelpdf.com/en/free-e-invoice-generator)** · **[E-Invoice XML to Excel (.CSV) & JSON](https://levelpdf.com/en/convert-einvoice-xml-to-excel-csv-json)** · **[PDF vs. XML IBAN-Fraud Detector](https://levelpdf.com/en/hybrid-pdf-xml-discrepancy-iban-fraud-checker)**
- **[Official Anthropic MCP Registry (`io.github.francis-lhj1994/levelpdf-mcp` v3.0.0 · 14 Tools)](https://github.com/francis-lhj1994/levelpdf-mcp)** · **[Remote MCP (`https://levelpdf.com/mcp`)](https://levelpdf.com/mcp)** · **[Glama MCP Directory](https://glama.ai/mcp/servers/francis-lhj1994/levelpdf-mcp)**
- **[Official AI Agent Skill (`npx skills add francis-lhj1994/eu-einvoice-skill`)](https://github.com/francis-lhj1994/eu-einvoice-skill)** · **[GitHub Action CI Gate (`francis-lhj1994/einvoice-validator-action@v1`)](https://github.com/francis-lhj1994/einvoice-validator-action)**

## License

MIT © [LevelPDF.com](https://levelpdf.com)
