export const rules = {
  required: (v) => (String(v ?? '').trim() ? null : 'This field is required.'),
  fullName: (v) => {
    const s = String(v || '').trim();
    return s.length >= 2 && s.length <= 80 ? null : 'Enter your full name (2-80 characters).';
  },
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()) ? null : 'Enter a valid email address.'),
  phone: (v) => (/^0[0-9]{10}$/.test(String(v || '').trim()) ? null : 'Enter an 11-digit phone number starting with 0.'),
  password: (v) => {
    const s = String(v || '');
    if (s.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(s) || !/[0-9]/.test(s)) return 'Use letters and at least one number.';
    return null;
  },
  accountNumber: (v) => (/^[0-9]{10}$/.test(String(v || '').trim()) ? null : 'Account number must be 10 digits.'),
  reference: (v) => {
    const s = String(v || '').trim();
    return s.length >= 3 && s.length <= 100 ? null : 'Enter a payment reference (3-100 characters).';
  },
  amount: (v, min = 1) => {
    const n = Number(v);
    if (!isFinite(n) || n <= 0) return 'Enter a valid amount.';
    if (n < min) return `Minimum amount is ${min}.`;
    if (n > 1e9) return 'Amount is too large.';
    return null;
  },
  text: (max) => (v) => (String(v || '').length <= max ? null : `Maximum ${max} characters.`)
};

// schema: { fieldName: [validatorFn, ...] }  -> returns { ok, errors }
export function validate(values, schema) {
  const errors = {};
  for (const [field, fns] of Object.entries(schema)) {
    for (const fn of fns) {
      const msg = fn(values[field]);
      if (msg) { errors[field] = msg; break; }
    }
  }
  return { ok: Object.keys(errors).length === 0, errors };
}
