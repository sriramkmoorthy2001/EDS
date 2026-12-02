import { createOptimizedPicture } from '../../scripts/aem.js';
import { createArrowCircle } from '../../scripts/ui.js';

function observeRise(root) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll('.rise').forEach((el) => io.observe(el));
  }));
}

export default function decorate(block) {
  const rows = [...block.children];

  let heading = '';
  let desc = '';
  let imgEl = null;
  let ctaLink = null;

  // rows are read by content type (heading / image / link-only / text), not
  // by fixed position, so authors can add an image row anywhere in the block.
  rows.forEach((row) => {
    const img = row.querySelector('img');
    const h = row.querySelector('h1,h2,h3,h4');
    if (img) {
      imgEl = img;
      return;
    }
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

  // the authored image becomes a full-bleed background for the whole section
  const section = block.closest('.section');
  if (imgEl && section) {
    const bg = document.createElement('figure');
    bg.className = 'spotlight-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.append(createOptimizedPicture(imgEl.src, '', false, [
      { media: '(min-width: 900px)', width: '2000' },
      { width: '900' },
    ]));
    section.prepend(bg);
  }

  const text = document.createElement('div');
  text.className = 'spotlight-text rise';

  if (heading) {
    const h2 = document.createElement('h2');
    h2.textContent = heading;
    text.append(h2);
  }
  if (desc) {
    const p = document.createElement('p');
    p.textContent = desc;
    text.append(p);
  }
  if (ctaLink) {
    const a = document.createElement('a');
    a.href = ctaLink.href;
    a.className = 'cta-primary cta-primary-on-dark arrow-trigger';
    const label = document.createElement('span');
    label.textContent = ctaLink.textContent;
    a.append(label, createArrowCircle());
    text.append(a);
  }

  const inner = document.createElement('div');
  inner.className = 'spotlight-inner';
  inner.append(text);
  block.append(inner);

  observeRise(block);
}
