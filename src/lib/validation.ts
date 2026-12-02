export function passwordRules(pw: string) {
  return [
    { label: 'At least 8 characters', ok: pw.length >= 8 },
    { label: 'At least 1 number', ok: /\d/.test(pw) },
    { label: 'At least one special character', ok: /[^A-Za-z0-9]/.test(pw) },
  ];
}
