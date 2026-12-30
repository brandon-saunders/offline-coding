export function pdf(): string {
  const stream = 'BT /F1 12 Tf 50 100 Td (A practice question) Tj ET'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream'
  ]
  let content = '%PDF-1.4\n'
  let xref = 'xref\n0 6\n0000000000 65535 f \n'
  objects.forEach((obj, i) => {
    xref += String(content.length).padStart(10, '0') + ' 00000 n \n'
    content += i + 1 + ' 0 obj\n' + obj + '\nendobj\n'
  })
  return (
    content + xref + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + content.length + '\n%%EOF'
  )
}
