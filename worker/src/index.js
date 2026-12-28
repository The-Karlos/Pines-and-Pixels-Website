const MAX_BODY_BYTES = 20_000;
const RESEND_URL = 'https://api.resend.com/emails';

const REQUEST_TYPES = ['New website', 'Existing website improvements', 'Ongoing website management', 'Free Online Checkup'];

const FIELDS = [
  ['name', 'Name', { required: true, max: 120 }],
  ['business', 'Business', { required: true, max: 160 }],
  ['email', 'Email', { required: true, max: 254 }],
  ['phone', 'Phone', { max: 40 }],
  ['website', 'Current website', { max: 300 }],
  ['service', 'Request type', { required: true, options: REQUEST_TYPES }],
  ['plan', 'Hosting or care plan', { max: 80 }],
  ['platform', 'Preferred platform', { max: 80 }],
  ['template', 'Sample design', { max: 120 }],
  ['size', 'Website size', { max: 80 }],
  ['pages', 'Approximate pages', { max: 80 }],
  ['timeline', 'Ideal timeline', { max: 120 }],
  ['budget', 'Approximate budget', { max: 120 }],
  ['details', 'Anything else', { max: 5000, multiline: true }]
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function json(body, status, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers }
  });
}

function clean(value, multiline) {
  const text = typeof value === 'string' ? value.trim() : '';
  // Single-line fields must not carry line breaks into the email subject or field labels.
  return multiline ? text.replace(/\r\n?/g, '\n') : text.replace(/[\r\n\t]+/g, ' ');
}

export function validateQuote(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { data: {}, errors: ['Invalid request.'] };
  }
  const data = {};
  const errors = [];
  for (const [name, label, rules] of FIELDS) {
    const value = clean(input[name], rules.multiline);
    if (rules.required && !value) errors.push(`${label} is required.`);
    if (rules.max && value.length > rules.max) errors.push(`${label} is too long.`);
    if (rules.options && value && !rules.options.includes(value)) errors.push(`${label} is not valid.`);
    data[name] = value;
  }
  if (data.email && !EMAIL_PATTERN.test(data.email)) errors.push('Email is not valid.');
  return { data, errors };
}

export function formatQuoteEmail(data) {
  const lines = FIELDS.filter(([, , rules]) => !rules.multiline).map(
    ([name, label]) => `${label}: ${data[name] || 'Not provided'}`
  );
  return {
    subject: `Website quote request: ${data.service} - ${data.business}`,
    text: [...lines, '', 'Anything else:', data.details || 'Not provided'].join('\n')
  };
}

export default {
  async fetch(request, env) {
    // Browsers send "null" (or sometimes nothing) for pages opened from file://.
    const origin = request.headers.get('Origin') || 'null';
    const permitted = allowedOrigins(env).includes(origin);
    const cors = permitted ? corsHeaders(origin) : {};

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: permitted ? 204 : 403, headers: cors });
    }
    if (request.method !== 'POST') {
      return json({ error: 'Method not allowed.' }, 405, { ...cors, Allow: 'POST, OPTIONS' });
    }
    if (!permitted) {
      return json({ error: 'Origin not allowed.' }, 403);
    }
    if (!String(request.headers.get('Content-Type') || '').includes('application/json')) {
      return json({ error: 'Expected JSON.' }, 415, cors);
    }
    if (!env.RESEND_API_KEY || !env.FROM_EMAIL || !env.TO_EMAIL) {
      console.error('Quote endpoint is missing RESEND_API_KEY, FROM_EMAIL, or TO_EMAIL.');
      return json({ error: 'The quote service is not available right now.' }, 500, cors);
    }

    if (env.QUOTE_RATE_LIMITER) {
      const key = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.QUOTE_RATE_LIMITER.limit({ key });
      if (!success) {
        return json({ error: 'Too many requests. Please try again in a minute.' }, 429, cors);
      }
    }

    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
      return json({ error: 'Request is too large.' }, 413, cors);
    }
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      return json({ error: 'Invalid JSON.' }, 400, cors);
    }

    // Hidden field people never see; automated spam tends to fill it in.
    if (input && typeof input.company_site === 'string' && input.company_site.trim()) {
      return json({ ok: true }, 200, cors);
    }

    const { data, errors } = validateQuote(input);
    if (errors.length) {
      return json({ error: errors.join(' ') }, 400, cors);
    }

    const { subject, text } = formatQuoteEmail(data);
    let response;
    try {
      response = await fetch(RESEND_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: env.FROM_EMAIL,
          to: [env.TO_EMAIL],
          reply_to: data.email,
          subject,
          text
        })
      });
    } catch (error) {
      console.error('Resend request could not be completed.', error);
    }
    if (!response || !response.ok) {
      if (response) console.error(`Resend request failed with status ${response.status}.`);
      return json({ error: 'Your request could not be sent right now.' }, 502, cors);
    }
    return json({ ok: true }, 200, cors);
  }
};
