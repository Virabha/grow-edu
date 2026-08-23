import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { CERTIFICATE_PRESETS } from '../src/certificate-template/presets';
import { renderCertificatePdf } from '../src/certificate-template/certificate-pdf.renderer';

const OUT = join(__dirname, '..', '..', '.scratch', 'certificate-samples');

async function main() {
  mkdirSync(OUT, { recursive: true });
  for (const preset of CERTIFICATE_PRESETS) {
    const pdf = await renderCertificatePdf(preset.design, {
      learnerName: 'Ananya Rao',
      courseTitle: 'UPSC Prelims: Complete General Studies',
      completionDate: '14 August 2026',
      certificateId: 'GRO-A1B2C3-D4E5F6-2026',
      grade: '87%',
      verifyUrl: 'https://grotutor.com/verify/abc123',
    });
    writeFileSync(join(OUT, `${preset.key}.pdf`), pdf);
    console.log(`  ${preset.name.padEnd(24)} ${preset.category.padEnd(14)} ${(pdf.length / 1024).toFixed(0)}kb`);
  }
  console.log(`\n${CERTIFICATE_PRESETS.length} samples written to ${OUT}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
