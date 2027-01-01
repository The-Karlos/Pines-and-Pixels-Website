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

// Mobile browsers render some of these symbols as color emoji; the text
// variation selector keeps the same glyphs used on desktop.
const textGlyphs = /([↗↓☰✳★])(?!\uFE0E)/g;
const glyphWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
const glyphNodes = [];
while (glyphWalker.nextNode()) {
  if (/[↗↓☰✳★]/.test(glyphWalker.currentNode.nodeValue)) glyphNodes.push(glyphWalker.currentNode);
}
glyphNodes.forEach((node) => { node.nodeValue = node.nodeValue.replace(textGlyphs, '$1\uFE0E'); });

// On mobile the dropdown submenus collapse behind a toggle next to their link.
document.querySelectorAll('.nav-dropdown').forEach((dropdown) => {
  const link = dropdown.querySelector(':scope > a');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'submenu-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', `${link.textContent.trim()} submenu`);
  toggle.addEventListener('click', () => {
    const open = dropdown.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  link.after(toggle);
});

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = new Date().getFullYear();
});

// Entrance animations are a desktop nicety. Skipping the observer setup on
// small screens keeps mobile from paying for code that only shifts things
// into place, and nothing on the page depends on it to be visible.
if (window.matchMedia && typeof Element.prototype.animate === 'function') {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = window.matchMedia('(max-width: 700px)');
  const activeAnimations = new Set();
  const reveal = (element, horizontal = false, delay = 0) => {
    if (reducedMotion.matches) return;
    const animation = element.animate(
      [
        { opacity: horizontal ? 0.1 : 0.25, transform: horizontal ? 'translateX(48px)' : 'translateY(14px)' },
        { opacity: 1, transform: 'translate(0, 0)' }
      ],
      { duration: horizontal ? 850 : 550, delay, easing: 'ease-out', fill: 'backwards' }
    );
    activeAnimations.add(animation);
    animation.onfinish = animation.oncancel = () => activeAnimations.delete(animation);
  };

  if (!reducedMotion.matches && !smallScreen.matches) {
    const revealHomeHero = () => {
      document.querySelectorAll('.hero-copy, .hero-sample, .hero-media').forEach((element, index) => reveal(element, true, index * 90));
    };
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(revealHomeHero);
    } else {
      revealHomeHero();
    }
    const sections = document.querySelectorAll('main > section:not(.hero):not(.hero-photo)');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05 });
      sections.forEach((section) => observer.observe(section));
    } else {
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top < window.innerHeight) reveal(section);
      });
    }
  }
  if (typeof reducedMotion.addEventListener === 'function') {
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) activeAnimations.forEach((animation) => animation.cancel());
    });
  }
}

// Shared by the quote form and the free-checkup form. Each form carries its
// own data-endpoint, fields, and status line.
function initForm(quoteForm) {
  const submitButton = quoteForm.querySelector('button[type="submit"]');
  if (!submitButton) return;

  const parameters = new URLSearchParams(window.location.search);
  const service = quoteForm.elements.namedItem('service');
  const plan = quoteForm.elements.namedItem('plan');
  const selectedService = parameters.get('service');
  const serviceSelect = service && service.tagName === 'SELECT' ? service : null;
  if (serviceSelect && selectedService === 'New website design') {
    service.value = 'New website';
  } else if (serviceSelect && selectedService && Array.from(serviceSelect.options).some((option) => option.value === selectedService)) {
    serviceSelect.value = selectedService;
  } else if (serviceSelect && plan && selectedService && Array.from(plan.options).some((option) => option.value === selectedService)) {
    serviceSelect.value = 'Ongoing website management';
    plan.value = selectedService;
  }
  for (const name of ['template']) {
    const field = quoteForm.elements.namedItem(name);
    const selected = parameters.get(name);
    if (field && selected && Array.from(field.options).some((option) => option.value === selected)) {
      field.value = selected;
    }
  }

  const endpoint = (quoteForm.dataset.endpoint || '').trim();
  const isSpanish = document.documentElement.lang.toLowerCase().startsWith('es');
  const sendLabel = isSpanish ? 'Enviar mi solicitud' : 'Send my request';
  const status = quoteForm.querySelector('.form-status');
  const buttonLabel = submitButton.querySelector('.button-label');
  const showStatus = (message, tone) => {
    status.textContent = message;
    status.dataset.tone = tone;
    status.hidden = false;
  };

  submitButton.disabled = false;
  const scriptNotice = quoteForm.querySelector('.quote-script-notice');
  if (scriptNotice) scriptNotice.hidden = true;
  quoteForm.addEventListener('input', () => {
    status.hidden = true;
  });

  quoteForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!endpoint) {
      showStatus(isSpanish ? 'El formulario no está disponible en este momento. Por favor, escríbanos directamente por correo electrónico.' : 'The form isn’t available right now. Please email us directly.', 'error');
      return;
    }

    submitButton.disabled = true;
    buttonLabel.textContent = isSpanish ? 'Enviando…' : 'Sending…';
    showStatus(isSpanish ? 'Enviando su solicitud…' : 'Sending your request…', 'pending');
    const payload = Object.fromEntries(new FormData(quoteForm));
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 15000) : null;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(response.status < 500 && result.error ? result.error : '');
      quoteForm.reset();
      showStatus(isSpanish ? '¡Gracias! Su solicitud fue enviada. Nos comunicaremos pronto.' : 'Thank you! Your request was sent. We’ll be in touch soon.', 'success');
    } catch (error) {
      const reason = error && error.name !== 'AbortError' && error.message ? `${error.message} ` : '';
      showStatus(
        isSpanish
          ? `${reason}No pudimos enviar su solicitud. Por favor, revise el formulario e inténtelo de nuevo.`
          : `${reason}We couldn’t send your request. Please check the form and try again.`,
        'error'
      );
    } finally {
      if (timeout) clearTimeout(timeout);
      submitButton.disabled = false;
      buttonLabel.textContent = sendLabel;
    }
  });
}

document.querySelectorAll('.quote-form').forEach(initForm);
