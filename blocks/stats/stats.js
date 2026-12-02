const COUNT_MS = 1600;

function observeRise(root) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll('.rise').forEach((el) => io.observe(el));
  }));
}

/**
 * Splits a value like "190+" or "99.99%" into prefix / number / suffix.
 * Returns null for non-numeric values such as "Millions" so they stay static.
 */
function parseValue(text) {
  const match = text.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, raw, suffix] = match;
  const decimals = raw.includes('.') ? raw.split('.')[1].length : 0;
  return {
    prefix,
    suffix,
    decimals,
    grouped: raw.includes(','),
    target: parseFloat(raw.replace(/,/g, '')),
  };
}

function formatNumber({ decimals, grouped }, n) {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: grouped,
  });
}

function countUp(el, parsed) {
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / COUNT_MS);
    const eased = 1 - (1 - t) ** 4;
    el.textContent = `${parsed.prefix}${formatNumber(parsed, parsed.target * eased)}${parsed.suffix}`;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export default function decorate(block) {
  const items = [...block.children].map((row) => {
    const cells = [...row.children];
    return {
      value: cells[0]?.textContent.trim() || '',
      label: cells[1]?.textContent.trim() || '',
    };
  });

  block.textContent = '';

  const grid = document.createElement('div');
  grid.className = 'stats-grid';

  const counters = [];

  items.forEach(({ value, label }, i) => {
    const item = document.createElement('div');
    item.className = 'stats-item rise';
    item.style.transitionDelay = `${i * 100}ms`;

    const valueEl = document.createElement('div');
    valueEl.className = 'stats-value';
    valueEl.textContent = value;

    const labelEl = document.createElement('div');
    labelEl.className = 'stats-label';
    labelEl.textContent = label;

    item.append(valueEl, labelEl);
    grid.append(item);

    const parsed = parseValue(value);
    if (parsed) counters.push({ item, valueEl, parsed });
  });

  block.append(grid);
  observeRise(block);

  // numeric values count up from zero the first time they scroll into view
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && counters.length) {
    counters.forEach(({ valueEl, parsed }) => {
      valueEl.textContent = `${parsed.prefix}${formatNumber(parsed, 0)}${parsed.suffix}`;
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const counter = counters.find((c) => c.item === e.target);
        if (counter) countUp(counter.valueEl, counter.parsed);
      });
    }, { threshold: 0.4 });
    counters.forEach(({ item }) => io.observe(item));
  }
}
