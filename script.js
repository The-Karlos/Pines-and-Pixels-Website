document.documentElement.classList.add('js-enabled');

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-nav');

if (menuButton && navigation) {
  menuButton.addEventListener('click', () => {
    const expanded = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!expanded));
    navigation.classList.toggle('is-open', !expanded);
  });
}

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const quoteForm = document.querySelector('#quote-form');
if (quoteForm) {
  const preparedMessage = document.querySelector('#prepared-message');
  const emailCopy = document.querySelector('#email-copy');
  const submitButton = quoteForm.querySelector('button[type="submit"]');
  const parameters = new URLSearchParams(window.location.search);
  for (const name of ['service', 'platform', 'template']) {
    const field = quoteForm.elements.namedItem(name);
    const selected = parameters.get(name);
    if (selected && Array.from(field.options).some((option) => option.value === selected)) {
      field.value = selected;
    }
  }

  submitButton.disabled = false;
  document.querySelector('#quote-script-notice').hidden = true;
  quoteForm.addEventListener('input', (event) => {
    if (event.target !== emailCopy) {
      preparedMessage.hidden = true;
    }
  });
  quoteForm.addEventListener('change', () => {
    preparedMessage.hidden = true;
  });

  quoteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = new FormData(quoteForm);
    const value = (name) => String(fields.get(name) || '').trim() || 'Not provided';
    const subject = `Website quote request: ${value('service')}`;
    const body = [
      `Name: ${value('name')}`,
      `Email: ${value('email')}`,
      `Business: ${value('business')}`,
      `Current website: ${value('website')}`,
      `Service: ${value('service')}`,
      `Preferred platform: ${value('platform')}`,
      `Sample design: ${value('template')}`,
      `Website size: ${value('size')}`,
      `Approximate pages: ${value('pages')}`,
      `Ideal timeline: ${value('timeline')}`,
      '',
      'Project details:',
      value('details')
    ].join('\r\n');
    emailCopy.value = `To: pinesnpixels@gmail.com\r\nSubject: ${subject}\r\n\r\n${body}`;
    preparedMessage.hidden = false;
    window.location.href = `mailto:pinesnpixels@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}
