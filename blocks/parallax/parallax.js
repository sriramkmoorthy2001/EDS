import { createOptimizedPicture } from '../../scripts/aem.js';
import { createArrowCircle, revealOnScroll } from '../../scripts/ui.js';

/**
 * Full-width image band with a classic parallax scroll: the photo moves slower
 * than the page while a white card with the message sits on top.
 * Rows are read by content type, in any order:
 * | image |  | heading |  | text |  | link |
 */
const RANGE = 0.16; // how far the photo travels, as a share of the band height

export default function decorate(block) {
  let heading = '';
  let desc = '';
  let imgEl = null;
  let ctaLink = null;

  [...block.children].forEach((row) => {
    const img = row.querySelector('img');
    if (img) {
      imgEl = img;
      return;
    }
    const h = row.querySelector('h1,h2,h3,h4');
    if (h) {
      heading = h.textContent.trim();
      return;
    }
    const link = row.querySelector('a[href]');
    if (link && row.textContent.trim() === link.textContent.trim()) {
      ctaLink = link;
      return;
    }
    const text = row.textContent.trim();
    if (text) desc = desc ? `${desc} ${text}` : text;
  });

  block.textContent = '';

  const section = block.closest('.section');
  let photo = null;
  if (imgEl && section) {
    const bg = document.createElement('figure');
    bg.className = 'parallax-bg';
    bg.setAttribute('aria-hidden', 'true');
    photo = document.createElement('div');
    photo.className = 'parallax-photo';
    photo.append(createOptimizedPicture(imgEl.src, '', false, [
      { media: '(min-width: 900px)', width: '2200' },
      { width: '1000' },
    ]));
    bg.append(photo);
    section.prepend(bg);
  }

  const card = document.createElement('div');
  card.className = 'parallax-card rise';
  if (heading) {
    const h2 = document.createElement('h2');
    h2.textContent = heading;
    card.append(h2);
  }
  if (desc) {
    const p = document.createElement('p');
    p.textContent = desc;
    card.append(p);
  }
  if (ctaLink) {
    const a = document.createElement('a');
    a.href = ctaLink.href;
    a.className = 'cta-primary arrow-trigger';
    const label = document.createElement('span');
    label.textContent = ctaLink.textContent;
    a.append(label, createArrowCircle());
    card.append(a);
  }

  const inner = document.createElement('div');
  inner.className = 'parallax-inner';
  inner.append(card);
  block.append(inner);
  revealOnScroll(block);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!photo || !section || reduceMotion) return;

  // -1 when the band is about to enter at the bottom, +1 as it leaves at the top
  const update = () => {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    const progress = (rect.top + rect.height / 2 - vh / 2) / (vh / 2 + rect.height / 2);
    const clamped = Math.max(-1, Math.min(1, progress));
    photo.style.transform = `translate3d(0, ${(-clamped * RANGE * rect.height).toFixed(1)}px, 0)`;
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      update();
      ticking = false;
    });
  };

  // only listen while the band is near the screen
  const io = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      update();
    } else {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    }
  }, { rootMargin: '200px 0px' });
  io.observe(section);
}
