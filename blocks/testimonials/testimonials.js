import { createOptimizedPicture } from '../../scripts/aem.js';
import { createIntro, extractIntro, revealOnScroll } from '../../scripts/ui.js';

/**
 * Testimonials carousel.
 * Optional intro: one-cell row with a heading, then an optional one-cell text row.
 * Each testimonial is a row: | quote | name (first line) + role (second line) | photo (optional) |
 * With a photo the slide shows a large portrait next to the quote.
 */
const AUTOPLAY_MS = 7000;

const ICONS = {
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
  quote: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.2 17.5C5 17.5 3.5 15.9 3.5 13.6c0-3.4 2.4-6.2 5.5-7.1l.6 1.3c-1.7.8-2.7 2.1-2.8 3.4.3-.1.6-.1.9-.1 1.8 0 3 1.2 3 2.9 0 1.6-1.4 3.5-3.5 3.5zm9.3 0c-2.2 0-3.7-1.6-3.7-3.9 0-3.4 2.4-6.2 5.5-7.1l.6 1.3c-1.7.8-2.7 2.1-2.8 3.4.3-.1.6-.1.9-.1 1.8 0 3 1.2 3 2.9 0 1.6-1.4 3.5-3.5 3.5z"/></svg>',
};

function readItem(row) {
  const [quoteCell, authorCell, photoCell] = row.children;
  const quote = quoteCell?.textContent.trim() || '';
  const lines = [...(authorCell?.querySelectorAll('p') || [])]
    .map((p) => p.textContent.trim())
    .filter(Boolean);
  let [name = '', role = ''] = lines;
  if (!lines.length) {
    [name = '', role = ''] = (authorCell?.textContent || '')
      .split('\n').map((l) => l.trim()).filter(Boolean);
  }
  const img = photoCell?.querySelector('img') || null;
  return {
    quote, name, role, src: img?.src || '', alt: img?.alt || name,
  };
}

function iconButton(className, label, svg) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.innerHTML = svg;
  return button;
}

function buildSlide(item, i, total) {
  const slide = document.createElement('figure');
  slide.className = 'testimonials-slide';
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-label', `${i + 1} of ${total}`);

  if (item.src) {
    slide.classList.add('has-portrait');
    const portrait = document.createElement('div');
    portrait.className = 'testimonials-portrait';
    portrait.append(createOptimizedPicture(item.src, item.alt, false, [
      { media: '(min-width: 900px)', width: '700' },
      { width: '500' },
    ]));
    slide.append(portrait);
  }

  const copy = document.createElement('div');
  copy.className = 'testimonials-copy';

  const mark = document.createElement('span');
  mark.className = 'testimonials-mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = ICONS.quote;

  const quote = document.createElement('blockquote');
  quote.textContent = item.quote;

  const caption = document.createElement('figcaption');
  const name = document.createElement('strong');
  name.textContent = item.name;
  caption.append(name);
  if (item.role) {
    const role = document.createElement('span');
    role.textContent = item.role;
    caption.append(role);
  }

  copy.append(mark, quote, caption);
  slide.append(copy);
  return slide;
}

export default function decorate(block) {
  const intro = createIntro(extractIntro(block));
  const items = [...block.children].map(readItem).filter((i) => i.quote);

  block.textContent = '';
  if (intro) block.append(intro);
  if (!items.length) return;

  const panel = document.createElement('div');
  panel.className = 'testimonials-panel rise';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-roledescription', 'carousel');
  panel.setAttribute('aria-label', 'Testimonials');

  const track = document.createElement('div');
  track.className = 'testimonials-track';
  const slides = items.map((item, i) => buildSlide(item, i, items.length));
  slides.forEach((slide) => track.append(slide));

  const controls = document.createElement('div');
  controls.className = 'testimonials-controls';
  const prev = iconButton('testimonials-arrow', 'Previous testimonial', ICONS.prev);
  const next = iconButton('testimonials-arrow', 'Next testimonial', ICONS.next);
  const dots = document.createElement('div');
  dots.className = 'testimonials-dots';
  const dotButtons = items.map((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'testimonials-dot';
    dot.setAttribute('aria-label', `Show testimonial ${i + 1} of ${items.length}`);
    dots.append(dot);
    return dot;
  });
  if (items.length > 1) controls.append(dots, prev, next);

  panel.append(track, controls);
  block.append(panel);

  let current = 0;
  let timer = null;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const show = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const on = i === current;
      slide.classList.toggle('is-active', on);
      slide.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    dotButtons.forEach((dot, i) => dot.classList.toggle('is-active', i === current));
  };

  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => {
    stop();
    if (reduceMotion || slides.length < 2) return;
    timer = setInterval(() => show(current + 1), AUTOPLAY_MS);
  };
  const go = (index) => { show(index); start(); };

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  dotButtons.forEach((dot, i) => dot.addEventListener('click', () => go(i)));
  panel.addEventListener('mouseenter', stop);
  panel.addEventListener('mouseleave', start);
  panel.addEventListener('focusin', stop);
  panel.addEventListener('focusout', start);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(current - 1);
    if (e.key === 'ArrowRight') go(current + 1);
  });

  show(0);
  start();
  revealOnScroll(block);
}
