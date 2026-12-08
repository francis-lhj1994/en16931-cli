# `en16931-cli` — European EN 16931 E-Invoice & PDF/A-3b CLI + Node.js SDK

[![EN 16931 Verified by LevelPDF.com](https://levelpdf.com/api/v1/badge/en16931.svg)](https://levelpdf.com)
[![Zero Data Retention](https://img.shields.io/badge/GDPR-Zero_Data_Retention-059669)](https://levelpdf.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Zero-dependency **Command-Line Interface (CLI)** and **Node.js 18+ ESM SDK** for **European `EN 16931` electronic invoicing** (**German `XRechnung 3.0`**, **French `Factur-X 1.07 ISO 19005-3 PDF/A-3b`**, **`ZUGFeRD 2.4`**, **Belgian `Peppol BIS Billing 3.0`**, and **Polish `KSeF FA(3)`**), powered by **[LevelPDF.com](https://levelpdf.com)** (zero data retention, no API key required).

---

## Instant CLI Usage (`npx` — Zero Install)

```bash
# 1. Validate & optionally Auto-Fix (BR-CO-10..16) any XML or Factur-X/ZUGFeRD PDF
npx -y github:francis-lhj1994/en16931-cli validate invoice.xml --fix

# 2. Convert between XRechnung 3.0 UBL, Peppol BIS 3.0, Factur-X CII, or ISO 19005-3 PDF/A-3b
npx -y github:francis-lhj1994/en16931-cli convert invoice.xml --to pdfa3 --out invoice-pdfa3b.pdf

# 3. Compute German B2G Leitweg-ID Check Digits (ISO 7064 Mod 97-10, 100% offline)
npx -y github:francis-lhj1994/en16931-cli leitweg 04011000 1234512345

# 4. Verify SEPA Bank IBAN Checksum (ISO 13616 Mod-97, 100% offline)
npx -y github:francis-lhj1994/en16931-cli iban DE89370400440532013000
```

---

## Free Zero-Upload Browser Tools & AI Ecosystem

- **[LevelPDF.com Studio (24 Free Local Browser Tools)](https://levelpdf.com)**
- **[Free Visual E-Invoice Generator (No Signup)](https://levelpdf.com/en/free-e-invoice-generator)** · **[E-Rechnung erstellen kostenlos (DE)](https://levelpdf.com/de/e-rechnung-erstellen-kostenlos)** · **[Générateur Factur-X Gratuit (FR)](https://levelpdf.com/fr/generateur-factur-x-gratuit)**
- **[Convert PDF to ISO 19005-3 PDF/A-3b](https://levelpdf.com/en/convert-pdf-to-pdfa)** · **[Zero-Trace GDPR PDF Redactor](https://levelpdf.com/en/redact-pdf)** · **[Unlock PDF Locally](https://levelpdf.com/en/unlock-pdf)**
- **[Remote Streamable-HTTP MCP Server (`https://levelpdf.com/mcp`)](https://levelpdf.com/mcp)**
- **[GitHub Action CI Gate (`francis-lhj1994/einvoice-validator-action@v1`)](https://github.com/francis-lhj1994/einvoice-validator-action)**

## License

MIT © [LevelPDF.com](https://levelpdf.com)
