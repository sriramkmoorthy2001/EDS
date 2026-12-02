import { createIntro, extractIntro, revealOnScroll } from '../../scripts/ui.js';

/**
 * Pricing with a Monthly / Annual switch.
 * Optional intro: one-cell row with a heading, then an optional one-cell text row.
 * Each plan is a row:
 * | name + short text | monthly price | annual price | feature list | link | badge (optional) |
 * A plan with a badge is shown as the highlighted plan.
 */
const COUNT_MS = 450;

function parsePrice(text) {
  const match = text.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!match) return { label: text };
  const [, symbol, raw, suffix] = match;
  return {
    symbol: symbol.trim(),
    amount: parseFloat(raw.replace(/,/g, '')),
    suffix: suffix.trim(),
  };
}

function readPlan(row) {
  const cells = [...row.children];
  const name = cells[0]?.querySelector('h1,h2,h3,h4,h5,h6')?.textContent.trim()
    || cells[0]?.textContent.trim() || '';
  const desc = cells[0]?.querySelector('p')?.textContent.trim() || '';
  const monthly = cells[1]?.textContent.trim() || '';
  const annual = cells[2]?.textContent.trim() || monthly;
  let features = [...(cells[3]?.querySelectorAll('li') || [])].map((li) => li.textContent.trim());
  if (!features.length) {
    features = [...(cells[3]?.querySelectorAll('p') || [])].map((p) => p.textContent.trim());
  }
  const link = cells[4]?.querySelector('a[href]') || null;
  const badge = cells[5]?.textContent.trim() || '';
  return {
    name,
    desc,
    prices: { monthly: parsePrice(monthly), annual: parsePrice(annual) },
    features: features.filter(Boolean),
    href: link?.href || '',
    linkText: link?.textContent.trim() || '',
    badge,
  };
}

function animateNumber(el, from, to) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) {
    el.textContent = to.toLocaleString('en-US');
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / COUNT_MS);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = Math.round(from + (to - from) * eased).toLocaleString('en-US');
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function buildPrice() {
  const wrap = document.createElement('p');
  wrap.className = 'pricing-price';
  const symbol = document.createElement('span');
  symbol.className = 'pricing-symbol';
  const amount = document.createElement('span');
  amount.className = 'pricing-amount';
  const period = document.createElement('span');
  period.className = 'pricing-period';
  wrap.append(symbol, amount, period);
  return {
    wrap, symbol, amount, period,
  };
}

function buildCard(plan) {
  const card = document.createElement('article');
  card.className = 'pricing-card rise';
  if (plan.badge) card.classList.add('is-featured');

  if (plan.badge) {
    const badge = document.createElement('span');
    badge.className = 'pricing-badge';
    badge.textContent = plan.badge;
    card.append(badge);
  }

  const h3 = document.createElement('h3');
  h3.textContent = plan.name;
  card.append(h3);

  if (plan.desc) {
    const p = document.createElement('p');
    p.className = 'pricing-desc';
    p.textContent = plan.desc;
    card.append(p);
  }

  const price = buildPrice();
  card.append(price.wrap);

  if (plan.features.length) {
    const ul = document.createElement('ul');
    ul.className = 'pricing-features';
    plan.features.forEach((f) => {
      const li = document.createElement('li');
      li.textContent = f;
      ul.append(li);
    });
    card.append(ul);
  }

  if (plan.href) {
    const a = document.createElement('a');
    a.href = plan.href;
    a.className = 'pricing-cta';
    a.textContent = plan.linkText || 'Get started';
    card.append(a);
  }

  return { card, price, plan };
}

export default function decorate(block) {
  const intro = createIntro(extractIntro(block), true);
  const plans = [...block.children].map(readPlan).filter((p) => p.name);

  block.textContent = '';

  const eyebrow = document.createElement('p');
  eyebrow.className = 'pricing-eyebrow';
  eyebrow.textContent = 'Pricing';
  block.append(eyebrow);
  if (intro) block.append(intro);

  // Monthly / Annual switch with a sliding pill
  let mode = 'monthly';
  const toggle = document.createElement('div');
  toggle.className = 'pricing-toggle rise';
  toggle.setAttribute('role', 'group');
  toggle.setAttribute('aria-label', 'Billing period');
  const pill = document.createElement('span');
  pill.className = 'pricing-toggle-pill';
  pill.setAttribute('aria-hidden', 'true');
  toggle.append(pill);
  const buttons = ['monthly', 'annual'].map((key) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pricing-toggle-btn';
    button.dataset.mode = key;
    button.textContent = key === 'monthly' ? 'Monthly' : 'Annual';
    toggle.append(button);
    return button;
  });

  // "Save 20%" badge, worked out from the best monthly vs annual difference
  const savings = Math.round(Math.max(0, ...plans.map(({ prices: { monthly, annual } }) => (
    monthly.amount && annual.amount ? ((monthly.amount - annual.amount) / monthly.amount) * 100 : 0
  ))));
  if (savings > 0) {
    const badge = document.createElement('span');
    badge.className = 'pricing-save';
    badge.textContent = `Save ${savings}%`;
    buttons[1].append(badge);
  }

  const grid = document.createElement('div');
  grid.className = 'pricing-grid';
  const cards = plans.map(buildCard);
  cards.forEach(({ card }, i) => {
    card.style.transitionDelay = `${i * 100}ms`;
    grid.append(card);
  });

  block.append(toggle, grid);

  const shown = new WeakMap();
  const render = (animate) => {
    cards.forEach(({ price, plan }) => {
      const data = plan.prices[mode];
      if (data.label) {
        price.symbol.textContent = '';
        price.amount.textContent = data.label;
        price.period.textContent = '';
        shown.set(price.amount, null);
        return;
      }
      price.symbol.textContent = data.symbol;
      price.period.textContent = data.suffix
        || (mode === 'annual' ? '/month, billed yearly' : '/month');
      const previous = shown.get(price.amount);
      if (animate && typeof previous === 'number') animateNumber(price.amount, previous, data.amount);
      else price.amount.textContent = data.amount.toLocaleString('en-US');
      shown.set(price.amount, data.amount);
    });
  };

  const movePill = () => {
    const active = buttons.find((b) => b.dataset.mode === mode);
    if (!active || !active.offsetWidth) return;
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.transform = `translateX(${active.offsetLeft}px)`;
  };

  const setMode = (next, animate = true) => {
    mode = next;
    buttons.forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on);
    });
    movePill();
    render(animate);
  };
  buttons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  setMode('monthly', false);

  if ('ResizeObserver' in window) new ResizeObserver(movePill).observe(toggle);
  requestAnimationFrame(() => {
    movePill();
    pill.classList.add('is-ready');
  });

  revealOnScroll(block);
}
