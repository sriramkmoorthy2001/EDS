import { createOptimizedPicture } from '../../scripts/aem.js';
import { createArrowCircle } from '../../scripts/ui.js';

// background crop (position / size) for every tile around the centre image
const COLLAGE_TILES = [
  ['0% 0%', '240%'],
  ['100% 0%', '240%'],
  ['50% 100%', '260%'],
  ['0% 100%', '220%'],
  null, // centre tile: the real, eagerly loaded picture
  ['100% 100%', '250%'],
  ['50% 0%', '230%'],
  ['0% 50%', '260%'],
  ['100% 50%', '240%'],
];

const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

function buildMockup() {
  const win = document.createElement('div');
  win.className = 'hero-mockup';
  win.innerHTML = `
    <div class="hero-titlebar">
      <div class="hero-tab-label">
        <span class="hero-tab-dot"></span>EDS Reports
      </div>
      <div class="hero-win-controls">
        <span class="hero-win-btn">&#x2013;</span>
        <span class="hero-win-btn">&#x25A1;</span>
        <span class="hero-win-btn hero-win-close">&#x2715;</span>
      </div>
    </div>
    <div class="hero-url-bar">
      <span class="hero-url-text">main--eds--sriramkmoorthy2001.aem.live/reports</span>
    </div>
    <div class="hero-mockup-body">
      <div class="hero-page-meta">
        <div class="hero-ph lg"></div>
        <div class="hero-ph md"></div>
      </div>
      <div class="hero-toolbar">
        <div class="hero-search-mock">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          Search reports…
        </div>
        <button class="hero-chip on" data-tag="" type="button">All</button>
        <button class="hero-chip" data-tag="Annual" type="button">Annual</button>
        <button class="hero-chip" data-tag="Monthly" type="button">Monthly</button>
        <button class="hero-chip" data-tag="Quarterly" type="button">Quarterly</button>
      </div>
      <div class="hero-cards">
        <div class="hero-card" data-tag="Annual">
          <div class="hero-card-img" style="background:#eef2f6"><span class="hero-card-badge">Annual</span></div>
          <div class="hero-card-body"><div class="hero-ph"></div><div class="hero-ph short"></div></div>
        </div>
        <div class="hero-card" data-tag="Monthly">
          <div class="hero-card-img" style="background:#f0f0f5"><span class="hero-card-badge">Monthly</span></div>
          <div class="hero-card-body"><div class="hero-ph"></div><div class="hero-ph short"></div></div>
        </div>
        <div class="hero-card" data-tag="Quarterly">
          <div class="hero-card-img" style="background:#f0f4f0"><span class="hero-card-badge">Quarterly</span></div>
          <div class="hero-card-body"><div class="hero-ph"></div><div class="hero-ph short"></div></div>
        </div>
      </div>
    </div>`;
  return win;
}

/**
 * Tilted grid of tiles inside a rounded frame. The centre tile is the real
 * authored image; the others are different crops of the same picture.
 */
function buildCollage(imgEl) {
  const picture = createOptimizedPicture(imgEl.src, imgEl.alt, true, [
    { media: '(min-width: 900px)', width: '900' },
    { width: '600' },
  ]);
  const { src } = picture.querySelector('img');

  const frame = document.createElement('div');
  frame.className = 'hero-collage';
  frame.setAttribute('role', 'img');
  frame.setAttribute('aria-label', imgEl.alt || '');

  const track = document.createElement('div');
  track.className = 'hero-collage-track';
  const grid = document.createElement('div');
  grid.className = 'hero-collage-grid';

  COLLAGE_TILES.forEach((crop) => {
    const tile = document.createElement('div');
    tile.className = 'hero-tile';
    if (crop) {
      const [position, size] = crop;
      tile.style.backgroundImage = `url("${src}")`;
      tile.style.backgroundPosition = position;
      tile.style.backgroundSize = size;
    } else {
      tile.classList.add('hero-tile-main');
      tile.append(picture);
    }
    grid.append(tile);
  });

  track.append(grid);
  frame.append(track);
  return frame;
}

function buildHeading(headingSource) {
  const h = document.createElement('h1');
  h.className = 'hero-heading';
  if (headingSource.querySelector('strong, em')) {
    // the author already marked the words to highlight
    h.innerHTML = headingSource.innerHTML;
    return h;
  }
  // otherwise highlight the last two words, like Dribbble's coloured phrase
  const words = headingSource.textContent.trim().split(/\s+/);
  const split = Math.max(0, words.length - 2);
  if (split) h.append(`${words.slice(0, split).join(' ')} `);
  const accent = document.createElement('span');
  accent.className = 'hero-accent';
  accent.textContent = words.slice(split).join(' ');
  h.append(accent);
  return h;
}

function buildChecklist(text) {
  const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const list = document.createElement('ul');
  list.className = 'hero-checks';
  sentences.forEach((sentence) => {
    const li = document.createElement('li');
    const check = document.createElement('span');
    check.className = 'hero-check';
    check.setAttribute('aria-hidden', 'true');
    check.innerHTML = CHECK_ICON;
    const span = document.createElement('span');
    span.textContent = sentence;
    li.append(check, span);
    list.append(li);
  });
  return list;
}

export default function decorate(block) {
  const rows = [...block.children];

  let headingSource = null;
  let descSource = null;
  let imgEl = null;
  let linkEls = [];

  // rows are read by content type (image / heading / links / text), not by
  // fixed position, so authors can add an image row anywhere in the block.
  rows.forEach((row) => {
    const img = row.querySelector('img');
    if (img) {
      imgEl = img;
      return;
    }
    const h = row.querySelector('h1,h2,h3,h4');
    if (h) {
      headingSource = h;
      return;
    }
    const links = [...row.querySelectorAll('a[href]')];
    if (links.length) {
      linkEls = links;
      return;
    }
    if (!descSource && row.textContent.trim()) descSource = row;
  });

  block.textContent = '';

  const textCol = document.createElement('div');
  textCol.className = 'hero-text';

  if (headingSource) textCol.append(buildHeading(headingSource));
  if (descSource) textCol.append(buildChecklist(descSource.textContent));

  if (linkEls.length) {
    const row = document.createElement('div');
    row.className = 'hero-btns';
    linkEls.forEach((a, i) => {
      const btn = document.createElement('a');
      btn.href = a.href;
      const label = document.createElement('span');
      label.textContent = a.textContent;
      btn.append(label);
      if (i === 0) {
        // the primary call to action used across the whole site
        btn.className = 'cta-primary arrow-trigger';
        btn.append(createArrowCircle());
      } else {
        btn.className = 'hero-btn hero-btn-outline';
      }
      row.append(btn);
    });
    textCol.append(row);
  }

  const mediaCol = document.createElement('div');
  mediaCol.className = 'hero-media';
  if (imgEl) {
    mediaCol.append(buildCollage(imgEl));
  } else {
    mediaCol.classList.add('hero-media-mock');
    mediaCol.append(buildMockup());
  }

  const main = document.createElement('div');
  main.className = 'hero-shell hero-main';
  main.append(textCol, mediaCol);
  block.append(main);

  // gentle pointer parallax on the collage (desktop pointers only)
  const collage = mediaCol.querySelector('.hero-collage');
  const canMove = collage
    && window.matchMedia('(hover: hover) and (min-width: 900px)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canMove) {
    const SHIFT = 18;
    block.addEventListener('pointermove', (e) => {
      const rect = block.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      collage.style.setProperty('--px', `${(-x * SHIFT).toFixed(1)}px`);
      collage.style.setProperty('--py', `${(-y * SHIFT).toFixed(1)}px`);
    });
    block.addEventListener('pointerleave', () => {
      collage.style.removeProperty('--px');
      collage.style.removeProperty('--py');
    });
  }

  mediaCol.querySelectorAll('.hero-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const { tag } = chip.dataset;
      mediaCol.querySelectorAll('.hero-chip').forEach((c) => c.classList.toggle('on', c === chip));
      mediaCol.querySelectorAll('.hero-card').forEach((card) => {
        card.style.display = !tag || card.dataset.tag === tag ? '' : 'none';
      });
    });
  });
}
