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

if (window.matchMedia && typeof Element.prototype.animate === 'function') {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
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

  if (!reducedMotion.matches) {
    const revealHomeHero = () => {
      document.querySelectorAll('.hero-copy, .hero-sample').forEach((element, index) => reveal(element, true, index * 90));
    };
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(revealHomeHero);
    } else {
      revealHomeHero();
    }
    const sections = document.querySelectorAll('main > section:not(.hero)');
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

const quoteForm = document.querySelector('#quote-form');
if (quoteForm) {
  const preparedMessage = document.querySelector('#prepared-message');
  const emailCopy = document.querySelector('#email-copy');
  const submitButton = quoteForm.querySelector('button[type="submit"]');
  const parameters = new URLSearchParams(window.location.search);
  const service = quoteForm.elements.namedItem('service');
  const plan = quoteForm.elements.namedItem('plan');
  const selectedService = parameters.get('service');
  if (selectedService === 'New website design') {
    service.value = 'New website';
  } else if (selectedService && Array.from(service.options).some((option) => option.value === selectedService)) {
    service.value = selectedService;
  } else if (selectedService && Array.from(plan.options).some((option) => option.value === selectedService)) {
    service.value = 'Ongoing website management';
    plan.value = selectedService;
  }
  for (const name of ['platform', 'template']) {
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
      `Business: ${value('business')}`,
      `Email: ${value('email')}`,
      `Phone: ${value('phone')}`,
      `Current website: ${value('website')}`,
      `Request type: ${value('service')}`,
      `Hosting or care plan: ${value('plan')}`,
      `Preferred platform: ${value('platform')}`,
      `Sample design: ${value('template')}`,
      `Website size: ${value('size')}`,
      `Approximate pages: ${value('pages')}`,
      `Ideal timeline: ${value('timeline')}`,
      `Approximate budget: ${value('budget')}`,
      '',
      'Anything else:',
      value('details')
    ].join('\r\n');
    emailCopy.value = `To: pinesnpixels@gmail.com\r\nSubject: ${subject}\r\n\r\n${body}`;
    preparedMessage.hidden = false;
    window.location.href = `mailto:pinesnpixels@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}
