/**
 * Builds the circular arrow used on cards and buttons. It rests pointing
 * up-right (↗); inside a `.arrow-trigger` parent it rotates to point right
 * (→) and fills with the accent colour on hover. See `.arrow-circle` in
 * styles.css.
 * @returns {HTMLSpanElement}
 */
export function createArrowCircle() {
  const span = document.createElement('span');
  span.className = 'arrow-circle';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  return span;
}

/**
 * Reads an optional section intro from the top of a block. Leading rows that
 * have a single cell are the intro: first a heading, then an optional text.
 * Those rows are removed from the block so the rest can be read as data.
 * @param {Element} block The block element
 * @returns {{heading?: string, desc?: string}}
 */
export function extractIntro(block) {
  const rows = [...block.children];
  const intro = {};
  let consumed = 0;
  while (consumed < 2 && rows[consumed] && rows[consumed].children.length === 1) {
    const cell = rows[consumed].firstElementChild;
    const heading = cell.querySelector('h1,h2,h3,h4');
    const text = cell.textContent.trim();
    if (heading && !intro.heading) intro.heading = heading.textContent.trim();
    else if (text && !intro.desc) intro.desc = text;
    else break;
    consumed += 1;
  }
  rows.slice(0, consumed).forEach((row) => row.remove());
  return intro;
}

/**
 * Builds the standard section intro (big heading + muted text).
 * @param {{heading?: string, desc?: string}} intro
 * @param {boolean} [centered] centre the intro
 * @returns {HTMLDivElement|null} null when there is nothing to show
 */
export function createIntro({ heading, desc }, centered = false) {
  if (!heading && !desc) return null;
  const wrap = document.createElement('div');
  wrap.className = `section-intro rise${centered ? ' is-centered' : ''}`;
  if (heading) {
    const h2 = document.createElement('h2');
    h2.textContent = heading;
    wrap.append(h2);
  }
  if (desc) {
    const p = document.createElement('p');
    p.textContent = desc;
    wrap.append(p);
  }
  return wrap;
}

/**
 * Fades `.rise` elements in the first time they scroll into view.
 * @param {Element} root Element containing `.rise` children
 */
export function revealOnScroll(root) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      // drop any stagger delay once revealed so hover effects respond instantly
      setTimeout(() => { e.target.style.transitionDelay = ''; }, 1500);
    });
  }, { threshold: 0.1 });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll('.rise').forEach((el) => io.observe(el));
  }));
}
