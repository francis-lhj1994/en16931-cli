#!/usr/bin/env node
/**
 * en16931-cli — Zero-Dependency CLI & Node.js ESM Client for European EN 16931 E-Invoicing
 * Powered by LevelPDF.com (Stateless Zero-Data-Retention Edge Engine)
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_API = process.env.LEVELPDF_API_URL || 'https://levelpdf.com';

export function mod97Alphanumeric(input) {
  const cleaned = String(input).replace(/\s+/g, '').toUpperCase();
  if (!/^[0-9A-Z]+$/.test(cleaned)) return -1;
  let expanded = '';
  for (let i = 0; i < cleaned.length; i++) {
    const code = cleaned.charCodeAt(i);
    expanded += code >= 65 && code <= 90 ? String(code - 55) : cleaned[i];
  }
  let remainder = 0;
  for (let i = 0; i < expanded.length; i += 7) {
    remainder = Number(String(remainder) + expanded.slice(i, i + 7)) % 97;
  }
  return remainder;
}

export function computeLeitwegId(coarseId, fineId = '') {
  const coarse = String(coarseId).trim();
  const fine = String(fineId).trim();
  const rem = mod97Alphanumeric(`${coarse}${fine}00`.toUpperCase());
  if (rem < 0) throw new Error('Invalid alphanumeric characters in Leitweg-ID.');
  const check = String(98 - rem).padStart(2, '0');
  return { leitwegId: `${coarse}-${fine}-${check}`, checkDigits: check };
}

export function verifyIban(rawIban) {
  const normalized = String(rawIban).replace(/[\s-]+/g, '').toUpperCase();
  if (normalized.length < 15 || normalized.length > 34 || !/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(normalized)) {
    return { valid: false, normalized, reason: 'Invalid IBAN length or country prefix.' };
  }
  const rem = mod97Alphanumeric(normalized.slice(4) + normalized.slice(0, 4));
  return rem === 1
    ? { valid: true, normalized }
    : { valid: false, normalized, reason: `Mod-97 remainder was ${rem} (expected 1).` };
}

export function computeIso11649Rf(rawInput) {
  const clean = String(rawInput).replace(/[^0-9A-Za-z]/g, '').toUpperCase();
  if (/^RF[0-9]{2}[0-9A-Z]{1,21}$/.test(clean)) {
    const valid = mod97Alphanumeric(clean.slice(4) + clean.slice(0, 4)) === 1;
    return { mode: 'verify', creditorReferenceRf: clean, valid };
  }
  const body = clean.slice(0, 21);
  if (!body) throw new Error('Provide 1-21 alphanumeric reference characters.');
  const rem = mod97Alphanumeric(`${body}RF00`);
  const check = String(98 - rem).padStart(2, '0');
  return { mode: 'generate', creditorReferenceRf: `RF${check}${body}`, checkDigits: check, valid: true };
}

export function verifySepaCreditorId(rawCid) {
  const normalized = String(rawCid || '').replace(/[\s-]+/g, '').toUpperCase();
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{3}[A-Z0-9]{1,28}$/.test(normalized)) {
    return { valid: false, normalized, reason: 'Invalid EPC058-16 SEPA Creditor Identifier structure.' };
  }
  const countryCode = normalized.slice(0, 2);
  const checkDigits = normalized.slice(2, 4);
  const businessCode = normalized.slice(4, 7);
  const nationalId = normalized.slice(7);
  const expectedRem = mod97Alphanumeric(`${nationalId}${countryCode}00`);
  const expectedCheckDigits = String(98 - expectedRem).padStart(2, '0');
  const rem = mod97Alphanumeric(`${nationalId}${countryCode}${checkDigits}`);
  return rem === 1
    ? { valid: true, normalized, countryCode, checkDigits, businessCode, nationalId }
    : {
        valid: false,
        normalized,
        countryCode,
        checkDigits,
        expectedCheckDigits,
        businessCode,
        nationalId,
        reason: `EPC058-16 Mod 97-10 failed (got ${checkDigits}, expected ${expectedCheckDigits}).`,
      };
}

export function formatBrDe18Skonto(days = 14, percent = 2, basisAmount) {
  const d = Math.max(1, Math.round(Number(days) || 14));
  const p = Number(percent);
  if (!Number.isFinite(p) || p <= 0 || p > 100) {
    throw new Error('Skonto percent must be between 0.01 and 100.00');
  }
  const basisPart =
    basisAmount !== undefined && Number.isFinite(Number(basisAmount)) && Number(basisAmount) > 0
      ? `BASISBETRAG=${Number(basisAmount).toFixed(2)}#`
      : '';
  const bt20Line = `#SKONTO#TAGE=${d}#PROZENT=${p.toFixed(2)}#${basisPart}\n`;
  return { valid: true, rule: 'BR-DE-18', days: d, percent: Number(p.toFixed(2)), bt20Line };
}

export function calculateOfflineEuLateInterest(
  principalAmount,
  overdueDays,
  jurisdiction = 'DE',
) {
  const rates = {
    DE: { annualRatePct: 10.27, flatFee: 40, currency: 'EUR', citation: '§ 288 Abs. 2 & 5 BGB' },
    FR: { annualRatePct: 12.15, flatFee: 40, currency: 'EUR', citation: 'Code de commerce Art. L441-10 & D441-5' },
    NL: { annualRatePct: 10.15, flatFee: 40, currency: 'EUR', citation: 'Art. 6:119a BW' },
    BE: { annualRatePct: 10.5, flatFee: 40, currency: 'EUR', citation: 'Wet 02/08/2002 Art. 5 & 6' },
    ES: { annualRatePct: 10.15, flatFee: 40, currency: 'EUR', citation: 'Ley 3/2004 Art. 7 & 8' },
    IT: { annualRatePct: 10.15, flatFee: 40, currency: 'EUR', citation: 'D.Lgs. 231/2002 Art. 5 & 6' },
    PL: { annualRatePct: 15.25, flatFee: 40, currency: 'EUR', citation: 'Ustawa o terminach zapłaty Art. 8 & 10' },
  };
  const jur = String(jurisdiction || 'DE').toUpperCase();
  const preset = rates[jur] || rates.DE;
  const principal = Math.max(0, Number(Number(principalAmount || 0).toFixed(2)));
  const days = Math.max(0, Math.round(Number(overdueDays) || 0));
  const interest =
    principal > 0 && days > 0
      ? Number(((principal * (preset.annualRatePct / 100) * days) / 365).toFixed(2))
      : 0;
  const flatFee = principal > 0 && days > 0 ? preset.flatFee : 0;
  const totalClaim = Number((principal + interest + flatFee).toFixed(2));
  return {
    jurisdiction: jur,
    legalCitation: preset.citation,
    principal,
    overdueDays: days,
    annualRatePct: preset.annualRatePct,
    statutoryInterest: interest,
    flatRecoveryFeeEur: flatFee,
    totalClaim,
  };
}

export async function verifyTaxAndPeppolId(identifier, { country, apiUrl = DEFAULT_API } = {}) {
  const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/v1/verify-tax-id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'en16931-cli/2.4.0' },
    body: JSON.stringify({ identifier, ...(country ? { country } : {}) }),
  });
  return res.json();
}

export async function validateInvoiceFile(
  filePath,
  { autoFix = false, strictMode = false, apiUrl = DEFAULT_API } = {},
) {
  const abs = path.resolve(process.cwd(), filePath);
  const ext = path.extname(abs).toLowerCase();
  const body =
    ext === '.pdf'
      ? { pdfBase64: fs.readFileSync(abs).toString('base64'), autoFix, strictMode }
      : { xml: fs.readFileSync(abs, 'utf8'), autoFix, strictMode };

  const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/v1/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'en16931-cli/3.0.0' },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function convertInvoiceXml(xmlString, { to = 'xrechnung', apiUrl = DEFAULT_API } = {}) {
  const base = apiUrl.replace(/\/+$/, '');
  if (to === 'pdfa3' || to === 'facturx-pdf') {
    const res = await fetch(`${base}/api/v1/convert/facturx-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'en16931-cli/2.4.0' },
      body: JSON.stringify({ xml: xmlString }),
    });
    return res.json();
  }
  const profileMap = {
    xrechnung: 'XRECHNUNG_3_0_UBL',
    peppol: 'PEPPOL_BIS_3_0',
    facturx: 'FACTURX_EN16931',
    zugferd: 'ZUGFERD_EN16931',
  };
  const targetProfile = profileMap[to.toLowerCase()] || 'XRECHNUNG_3_0_UBL';
  const res = await fetch(`${base}/api/v1/convert/xml`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'en16931-cli/2.4.0' },
    body: JSON.stringify({ xml: xmlString, targetProfile }),
  });
  return res.json();
}

function printHelp() {
  console.log(`en16931-cli v3.0.0 — European EN 16931 E-Invoice & PDF/A-3b CLI (https://levelpdf.com)

Usage:
  en16931 validate    <invoice.xml|invoice.pdf> [--fix] [--strict] [--json]
  en16931 convert     <invoice.xml> --to <xrechnung|peppol|facturx|zugferd|pdfa3> [--out <file>]
  en16931 credit-note <invoice.xml> [--number <CN-ID>] [--out <file>]
  en16931 vat-summary <inv1.xml> [inv2.xml...] [--jurisdiction <DE_USTVA|FR_CA3|NL_BTW|BE_INTERVAT|PL_JPK_V7M|ES_MODELO_303|IT_LIQUIDAZIONE_IVA>]
  en16931 vat         <EU_VAT_OR_ENTERPRISE_ID> [--country <DE|FR|BE|NL|PL|IT|ES|AT|CH>]
  en16931 skonto      <days> <percent> [--basis <amount>]
  en16931 dunning     <principalAmount> <overdueDays> [--jurisdiction <DE|FR|NL|BE|ES|IT|PL>]
  en16931 creditor-id <SEPA_CREDITOR_ID_BT90>
  en16931 leitweg     <coarseId> <fineId>
  en16931 iban        <IBAN>
  en16931 rf          <invoiceRefOrRfCode>

Zero data retention · 39 free local browser tools & 22 sample XML/PDF vectors:
  https://levelpdf.com/en/en16931-xml-validator
  https://levelpdf.com/en/xrechnung-zugferd-peppol-sample-xml-pdf-download`);
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === '--help' || cmd === '-h') {
    printHelp();
    return;
  }

  if (cmd === 'leitweg') {
    const [, coarse, fine] = args;
    if (!coarse || fine === undefined) {
      console.error('Usage: en16931 leitweg <coarseId> <fineId>');
      process.exitCode = 1;
      return;
    }
    console.log(JSON.stringify(computeLeitwegId(coarse, fine), null, 2));
    return;
  }

  if (cmd === 'iban') {
    const iban = args.slice(1).join('');
    const result = verifyIban(iban);
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exitCode = 1;
    return;
  }

  if (cmd === 'creditor-id') {
    const cid = args.slice(1).join('');
    if (!cid) {
      console.error('Usage: en16931 creditor-id <SEPA_CREDITOR_ID_BT90>');
      process.exitCode = 1;
      return;
    }
    const result = verifySepaCreditorId(cid);
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exitCode = 1;
    return;
  }

  if (cmd === 'skonto') {
    const [, daysArg, pctArg] = args;
    const bIdx = args.indexOf('--basis');
    const basis = bIdx > -1 ? Number(args[bIdx + 1]) : undefined;
    if (!daysArg || !pctArg) {
      console.error('Usage: en16931 skonto <days> <percent> [--basis <amount>]');
      process.exitCode = 1;
      return;
    }
    console.log(JSON.stringify(formatBrDe18Skonto(daysArg, pctArg, basis), null, 2));
    return;
  }

  if (cmd === 'dunning') {
    const [, amtArg, daysArg] = args;
    const jIdx = args.indexOf('--jurisdiction');
    const jur = jIdx > -1 ? args[jIdx + 1] : 'DE';
    if (!amtArg || !daysArg) {
      console.error('Usage: en16931 dunning <principalAmount> <overdueDays> [--jurisdiction <DE|FR|NL|BE|ES|IT|PL>]');
      process.exitCode = 1;
      return;
    }
    console.log(JSON.stringify(calculateOfflineEuLateInterest(amtArg, daysArg, jur), null, 2));
    return;
  }

  if (cmd === 'rf') {
    const refInput = args.slice(1).join('');
    if (!refInput) {
      console.error('Usage: en16931 rf <invoiceRefOrRfCode>');
      process.exitCode = 1;
      return;
    }
    const result = computeIso11649Rf(refInput);
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exitCode = 1;
    return;
  }

  if (cmd === 'vat') {
    const idArg = args[1];
    if (!idArg) {
      console.error('Usage: en16931 vat <EU_VAT_OR_ENTERPRISE_ID> [--country <DE|FR|BE|NL|PL|IT|ES|AT|CH>]');
      process.exitCode = 1;
      return;
    }
    const cIdx = args.indexOf('--country');
    const country = cIdx > -1 ? args[cIdx + 1] : undefined;
    const result = await verifyTaxAndPeppolId(idArg, { country });
    console.log(JSON.stringify(result, null, 2));
    if (!result.valid) process.exitCode = 1;
    return;
  }

  if (cmd === 'validate') {
    const target = args[1];
    if (!target) {
      console.error('Usage: en16931 validate <invoice.xml|invoice.pdf> [--fix] [--strict] [--json]');
      process.exitCode = 1;
      return;
    }
    const autoFix = args.includes('--fix');
    const strictMode = args.includes('--strict');
    const asJson = args.includes('--json');
    const data = await validateInvoiceFile(target, { autoFix, strictMode });
    if (asJson) {
      console.log(JSON.stringify(data, null, 2));
    } else if (data.validation) {
      const r = data.validation;
      console.log(
        `${r.valid ? 'PASS' : 'FAIL'} · Profile: ${r.detectedProfile} · Score: ${r.complianceScore}/100 · Errors: ${r.errorCount}${data.strictMode ? ' · [GoBD Strict Mode]' : ''}`,
      );
      if (Array.isArray(data.recordedRepairs) && data.recordedRepairs.length > 0) {
        console.log(`  Recorded GoBD Repairs (${data.recordedRepairs.length} edits):`);
        for (const ed of data.recordedRepairs) {
          console.log(`    [REPAIRED] ${ed.ruleId} (${ed.btId} ${ed.field}): ${ed.originalValue} -> ${ed.repairedValue}`);
        }
      }
      for (const iss of r.issues || []) {
        console.log(`  [${iss.severity}] ${iss.code} (${iss.btId || 'EN16931'}): ${iss.title}`);
      }
      console.log(
        `  Visual A4 PDF & GoBD Audit Certificate (100% local browser RAM): https://levelpdf.com/en/en16931-xml-validator`,
      );
    } else {
      console.error(data.error || 'Validation failed.');
      process.exitCode = 1;
      return;
    }
    if (!data.validation?.valid) process.exitCode = 1;
    return;
  }

  if (cmd === 'convert') {
    const target = args[1];
    const toIdx = args.indexOf('--to');
    const outIdx = args.indexOf('--out');
    const to = toIdx > -1 ? args[toIdx + 1] : 'xrechnung';
    const outFile = outIdx > -1 ? args[outIdx + 1] : null;
    if (!target) {
      console.error('Usage: en16931 convert <invoice.xml> --to <xrechnung|peppol|facturx|zugferd|pdfa3> [--out <file>]');
      process.exitCode = 1;
      return;
    }
    const xml = fs.readFileSync(path.resolve(process.cwd(), target), 'utf8');
    const data = await convertInvoiceXml(xml, { to });
    if (data.pdfBase64) {
      const dest = outFile || target.replace(/\.xml$/i, '-facturx-pdfa3b.pdf');
      fs.writeFileSync(dest, Buffer.from(data.pdfBase64, 'base64'));
      console.log(`Wrote ISO 19005-3 PDF/A-3b hybrid invoice -> ${dest}`);
    } else if (data.xml) {
      if (outFile) {
        fs.writeFileSync(outFile, data.xml, 'utf8');
        console.log(`Wrote ${data.targetProfile} XML -> ${outFile}`);
      } else {
        console.log(data.xml);
      }
    } else {
      console.error(data.error || 'Conversion failed.');
      process.exitCode = 1;
    }
    return;
  }

  if (cmd === 'credit-note') {
    const target = args[1];
    const numIdx = args.indexOf('--number');
    const outIdx = args.indexOf('--out');
    const creditNoteNumber = numIdx > -1 ? args[numIdx + 1] : undefined;
    const outFile = outIdx > -1 ? args[outIdx + 1] : null;
    if (!target) {
      console.error('Usage: en16931 credit-note <invoice.xml> [--number <CN-ID>] [--out <file>]');
      process.exitCode = 1;
      return;
    }
    const xml = fs.readFileSync(path.resolve(process.cwd(), target), 'utf8');
    const res = await fetch(`${DEFAULT_API}/api/v1/credit-note`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ xml, mode: 'FULL_CANCELLATION', creditNoteNumber }),
    });
    const data = await res.json();
    if (data.xml) {
      if (outFile) {
        fs.writeFileSync(outFile, data.xml, 'utf8');
        console.log(`Wrote EN 16931 TypeCode 381 Credit Note (${data.creditNoteNumber}, BT-25=${data.precedingInvoiceRef}) -> ${outFile}`);
      } else {
        console.log(data.xml);
      }
    } else {
      console.error(data.error || 'Credit note generation failed.');
      process.exitCode = 1;
    }
    return;
  }

  if (cmd === 'vat-summary') {
    const jIdx = args.indexOf('--jurisdiction');
    const jurisdiction = jIdx > 0 ? args[jIdx + 1] : 'DE_USTVA';
    const fileArgs = args
      .slice(1)
      .filter((a, idx) => a !== '--jurisdiction' && (jIdx <= 0 || idx + 1 !== jIdx + 1));
    if (fileArgs.length === 0) {
      console.error('Usage: en16931 vat-summary <inv1.xml> [inv2.xml...] [--jurisdiction DE_USTVA]');
      process.exitCode = 1;
      return;
    }
    const xmlList = fileArgs.map((fp) => fs.readFileSync(path.resolve(process.cwd(), fp), 'utf8'));
    const res = await fetch(`${DEFAULT_API.replace(/\/+$/, '')}/api/v1/vat-gobd-summary`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'en16931-cli/2.7.0' },
      body: JSON.stringify({ xmlList, jurisdiction }),
    });
    const data = await res.json();
    console.log(JSON.stringify(data, null, 2));
    if (!res.ok) process.exitCode = 1;
    return;
  }

  printHelp();
}

const isCli = (() => {
  if (!process.argv[1]) return false;
  try {
    return (
      import.meta.url === pathToFileURL(process.argv[1]).href ||
      import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href
    );
  } catch {
    return false;
  }
})();

if (isCli) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  });
}
