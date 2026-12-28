// Sign-up helpers, kept apart from the auth form: strength meter, match check, required fields.
export const RULES = [
  ['8+ characters', (v) => v.length >= 8],
  ['A number', (v) => /\d/.test(v)],
  ['A symbol', (v) => /[^A-Za-z0-9]/.test(v)],
];
const passed = (v) => RULES.filter(([, test]) => test(v)).length;

export function attachRegisterChecks(root) {
  const form = root.querySelector('.auth-form__form');
  const { password, confirmPassword: confirm, terms } = form.elements;
  const meter = document.createElement('div');
  meter.className = 'pw-meter';
  meter.hidden = true;
  meter.innerHTML = `<div class="pw-meter__track"><i></i></div><ul>${RULES.map(([t]) => `<li>${t}</li>`).join('')}</ul>`;
  password.closest('label').after(meter);
  const match = document.createElement('p');
  match.className = 'pw-match';
  match.setAttribute('role', 'status');
  confirm.closest('label').after(match);

  const creating = () => !terms.closest('label').hidden; // true only in register mode
  const update = () => {
    const score = passed(password.value);
    meter.hidden = !(creating() && document.activeElement === password); // only while typing it
    const bar = meter.querySelector('i');
    bar.style.width = `${(score / RULES.length) * 100}%`;
    bar.style.background = `hsl(${(score / RULES.length) * 120} 70% 42%)`; // red to green
    meter.querySelectorAll('li').forEach((li, i) => li.classList.toggle('is-met', RULES[i][1](password.value)));
    const same = password.value === confirm.value;
    match.textContent = creating() && confirm.value ? (same ? '✓ Passwords match' : '✗ Passwords do not match') : '';
    match.classList.toggle('is-met', same);
  };
  password.addEventListener('focus', update);
  password.addEventListener('blur', update);
  form.addEventListener('input', update);
  // Follow mode changes: only sign-up says "Create password".
  const onMode = () => {
    password.closest('label').querySelector('span').textContent = creating() ? 'Create password' : 'Password';
    update();
  };
  new MutationObserver(onMode).observe(terms.closest('label'), { attributeFilter: ['hidden'] });
  onMode();

  // Runs before the form's own submit handler.
  root.addEventListener('submit', (event) => {
    if (!creating()) return;
    let field = [...form.elements].find((el) => el.required && (el.type === 'checkbox' ? !el.checked : !el.value.trim()));
    let message = field === terms ? 'Please accept the Terms and Privacy Policy.' : 'Please fill in the fields marked *.';
    if (!field && passed(password.value) < RULES.length) [field, message] = [password, 'Make your password stronger: meet all three points.'];
    if (!field && password.value !== confirm.value) [field, message] = [confirm, 'Passwords do not match.'];
    if (!field) return;
    event.preventDefault();
    event.stopPropagation();
    const error = form.querySelector('.auth-form__error');
    error.textContent = message;
    error.hidden = false;
    field.focus();
    field.scrollIntoView({ block: 'center', behavior: 'smooth' });
    update();
  }, true);
}
