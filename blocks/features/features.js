import { createOptimizedPicture } from '../../scripts/aem.js';
import {
  createArrowCircle, createIntro, extractIntro, revealOnScroll,
} from '../../scripts/ui.js';

/**
 * Features walkthrough.
 * Optional intro: one-cell row with a heading, then an optional one-cell text row.
 * Each step is a row: | image | heading + text (+ optional link) |
 * On desktop the steps scroll while the image on the right stays pinned and
 * swaps to match the step in view. On small screens every step shows its own image.
 */
function readStep(row) {
  const [imageCell, textCell] = row.children;
  const img = imageCell?.querySelector('img');
  const heading = textCell?.querySelector('h1,h2,h3,h4,h5,h6')?.textContent.trim() || '';
  const link = textCell?.querySelector('a[href]') || null;
  const desc = [...(textCell?.querySelectorAll('p') || [])]
    .filter((p) => !p.querySelector('a') || p.textContent.trim() !== p.querySelector('a').textContent.trim())
    .map((p) => p.textContent.trim())
    .filter(Boolean)
    .join(' ');
  return {
    src: img?.src || '',
    alt: img?.alt || '',
    heading,
    desc,
    href: link?.href || '',
    linkText: link?.textContent.trim() || '',
  };
}

function buildPicture({ src, alt }, eager = false) {
  return createOptimizedPicture(src, alt, eager, [
    { media: '(min-width: 900px)', width: '1200' },
    { width: '750' },
  ]);
}

export default function decorate(block) {
  const intro = createIntro(extractIntro(block));
  const steps = [...block.children].map(readStep).filter((s) => s.heading || s.desc);

  block.textContent = '';
  if (intro) block.append(intro);

  const layout = document.createElement('div');
  layout.className = 'features-layout';

  const list = document.createElement('div');
  list.className = 'features-steps';

  const visual = document.createElement('div');
  visual.className = 'features-visual';
  visual.setAttribute('aria-hidden', 'true');

  // frames sit in their own clipped box so a tinted shape can peek out behind them
  const frameBox = document.createElement('div');
  frameBox.className = 'features-frames';
  visual.append(frameBox);

  const stepEls = [];
  const frames = [];

  steps.forEach((step, i) => {
    const el = document.createElement('article');
    el.className = 'features-step';
    el.dataset.index = i;

    // image shown inline on small screens
    if (step.src) {
      const media = document.createElement('div');
      media.className = 'features-step-media';
      media.append(buildPicture(step));
      el.append(media);
    }

    const body = document.createElement('div');
    body.className = 'features-step-body';
    if (step.heading) {
      const h3 = document.createElement('h3');
      h3.textContent = step.heading;
      body.append(h3);
    }
    if (step.desc) {
      const p = document.createElement('p');
      p.textContent = step.desc;
      body.append(p);
    }
    if (step.href) {
      const a = document.createElement('a');
      a.href = step.href;
      a.className = 'features-link arrow-trigger';
      const label = document.createElement('span');
      label.textContent = step.linkText || 'Learn more';
      a.append(label, createArrowCircle());
      body.append(a);
    }
    el.append(body);
    list.append(el);
    stepEls.push(el);

    // pinned image shown on desktop
    const frame = document.createElement('div');
    frame.className = 'features-frame';
    if (step.src) frame.append(buildPicture(step, i === 0));
    frameBox.append(frame);
    frames.push(frame);
  });

  layout.append(list, visual);
  block.append(layout);

  const setActive = (index) => {
    stepEls.forEach((el, i) => el.classList.toggle('is-active', i === index));
    frames.forEach((frame, i) => frame.classList.toggle('is-active', i === index));
  };
  setActive(0);

  // the step crossing the middle of the screen is the active one
  if ('IntersectionObserver' in window && stepEls.length > 1) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) setActive(Number(e.target.dataset.index));
      });
    }, { rootMargin: '-42% 0px -42% 0px' });
    stepEls.forEach((el) => io.observe(el));
  }

  revealOnScroll(block);
}
