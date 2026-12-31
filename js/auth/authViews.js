import { el, toast, withButton, showFieldErrors, friendlyError } from '../core/ui.js';
import { getState } from '../core/state.js';
import { register, login, logout, resendVerification, refreshVerification, forgotPassword, checkResetCode, completePasswordReset } from './auth.js';
import { updateMyProfile } from './profile.js';
import { go } from '../router.js';
import { APP } from '../config.js';

const field = (label, name, type = 'text', attrs = {}) =>
  el('div', { class: 'field' }, el('label', { for: name }, label), el('input', { id: name, name, type, ...attrs }));

function brand(sub) {
  return el('div', { class: 'auth-brand' },
    el('img', { class: 'logo-big', src: 'assets/img/logo.svg', alt: 'Dvillah logo' }),
    el('h1', {}, APP.name), el('p', {}, sub));
}
const card = (...kids) => el('div', { class: 'auth-wrap' }, el('div', { class: 'auth-card' }, ...kids));

function formHandler(form, errBox, action) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.replaceChildren(); errBox.className = '';
    showFieldErrors(form, {});
    const btn = form.querySelector('button[type=submit]');
    const values = Object.fromEntries(new FormData(form).entries());
    try { await withButton(btn, () => action(values)); }
    catch (err) {
      if (err.fields) showFieldErrors(form, err.fields);
      errBox.className = 'form-error'; errBox.textContent = err.fields ? err.message : friendlyError(err);
    }
  });
}

export function loginView(c) {
  const err = el('div');
  const form = el('form', { novalidate: true },
    field('Email', 'email', 'email', { autocomplete: 'email', placeholder: 'you@example.com' }),
    field('Password', 'password', 'password', { autocomplete: 'current-password' }),
    err, el('button', { class: 'btn block', type: 'submit' }, 'Log in'),
    el('div', { class: 'auth-links' }, el('a', { href: '#/forgot' }, 'Forgot password?'), el('a', { href: '#/register' }, 'Create account')));
  formHandler(form, err, async (v) => { await login(v.email, v.password); });
  c.append(card(brand('Sign in to Dvillah Bank and Services'), form,
    el('p', { class: 'faint center', style: 'margin-top:16px;font-size:.78rem' }, APP.simulationNotice)));
}

export function registerView(c) {
  const err = el('div');
  const form = el('form', { novalidate: true },
    field('Full name', 'fullName', 'text', { autocomplete: 'name' }),
    field('Email', 'email', 'email', { autocomplete: 'email' }),
    field('Phone number', 'phone', 'tel', { autocomplete: 'tel', placeholder: '08012345678', inputmode: 'numeric' }),
    field('Password', 'password', 'password', { autocomplete: 'new-password' }),
    el('small', { class: 'faint' }, 'At least 8 characters, with letters and a number.'),
    err, el('button', { class: 'btn block', type: 'submit', style: 'margin-top:12px' }, 'Create account'),
    el('div', { class: 'auth-links' }, el('span', { class: 'muted' }, 'Already registered?'), el('a', { href: '#/login' }, 'Log in')));
  formHandler(form, err, async (v) => { await register(v); toast('Account created. Check your email to verify it.', 'success'); });
  c.append(card(brand('Create your account'), form));
}

export function forgotView(c) {
  const err = el('div');
  const form = el('form', { novalidate: true },
    field('Email', 'email', 'email', { autocomplete: 'email' }), err,
    el('button', { class: 'btn block', type: 'submit' }, 'Send reset link'),
    el('div', { class: 'auth-links' }, el('a', { href: '#/login' }, 'Back to login')));
  formHandler(form, err, async (v) => {
    await forgotPassword(v.email);
    err.className = 'form-ok'; err.textContent = 'If an account exists for that email, a reset link has been sent.';
  });
  c.append(card(brand('Reset your password'), form));
}

// Optional custom action page: ?mode=resetPassword&oobCode=...
export async function resetView(c) {
  const q = new URLSearchParams(location.search);
  const code = q.get('oobCode');
  const err = el('div');
  if (!code) { c.append(card(brand('Reset password'), el('p', { class: 'form-error' }, 'This reset link is invalid.'), el('a', { class: 'btn block', href: '#/forgot' }, 'Request a new link'))); return; }
  let email = '';
  try { email = await checkResetCode(code); } catch (e) { c.append(card(brand('Reset password'), el('p', { class: 'form-error' }, friendlyError(e)), el('a', { class: 'btn block', href: '#/forgot' }, 'Request a new link'))); return; }
  const form = el('form', { novalidate: true },
    el('p', { class: 'muted', style: 'margin-bottom:12px' }, `Choose a new password for ${email}.`),
    field('New password', 'password', 'password', { autocomplete: 'new-password' }), err,
    el('button', { class: 'btn block', type: 'submit' }, 'Save password'));
  formHandler(form, err, async (v) => { await completePasswordReset(code, v.password); toast('Password updated. Please log in.', 'success'); history.replaceState(null, '', location.pathname); go('/login'); });
  c.append(card(brand('Set a new password'), form));
}

export function verifyView(c) {
  const s = getState();
  const msg = el('div');
  const check = el('button', { class: 'btn block', onclick: async (e) => {
    await withButton(e.target, async () => {
      try { const ok = await refreshVerification(); if (ok) { toast('Email verified.', 'success'); go('/'); } else { msg.className = 'form-error'; msg.textContent = 'Not verified yet. Open the link in your email first.'; } }
      catch (er) { msg.className = 'form-error'; msg.textContent = friendlyError(er); }
    });
  } }, "I've verified my email");
  const resend = el('button', { class: 'btn ghost block', style: 'margin-top:10px', onclick: async (e) => {
    await withButton(e.target, async () => {
      try { await resendVerification(); msg.className = 'form-ok'; msg.textContent = 'Verification email sent.'; }
      catch (er) { msg.className = 'form-error'; msg.textContent = friendlyError(er); }
    });
  } }, 'Resend verification email');
  c.append(card(brand('Verify your email'),
    el('p', { class: 'muted', style: 'margin-bottom:14px' }, `We sent a link to ${s.user?.email || 'your email'}. Verify it to unlock your account. Also check your spam folder.`),
    msg, check, resend,
    el('button', { class: 'btn ghost block', style: 'margin-top:10px', onclick: () => logout() }, 'Use a different account')));
}

export function profileView(c) {
  const s = getState();
  const p = s.profile || {};
  const err = el('div');
  const form = el('form', { novalidate: true },
    field('Full name', 'fullName', 'text', { value: p.fullName || '' }),
    field('Phone number', 'phone', 'tel', { value: p.phone || '', inputmode: 'numeric' }),
    el('div', { class: 'field' }, el('label', {}, 'Email'), el('input', { value: s.user?.email || '', disabled: true })),
    err, el('button', { class: 'btn', type: 'submit' }, 'Save changes'));
  formHandler(form, err, async (v) => { await updateMyProfile(v); toast('Profile updated.', 'success'); });
  c.append(el('div', { class: 'content' },
    el('div', { class: 'card' }, el('h2', {}, 'Account profile'),
      el('p', { class: 'muted', style: 'margin:6px 0 16px' }, s.isAdmin ? 'Administrator account' : 'Member account'), form),
    el('div', { class: 'card' }, el('h3', {}, 'Security'),
      el('p', { class: 'muted', style: 'margin:6px 0 12px' }, 'Your balances and payment records can only be changed by authorised administrators.'),
      el('a', { class: 'btn ghost small', href: '#/forgot' }, 'Change password by email'),
      el('button', { class: 'btn danger small', style: 'margin-left:8px', onclick: () => logout() }, 'Log out'))));
}
