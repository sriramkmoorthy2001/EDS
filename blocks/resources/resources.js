import { createArrowCircle } from '../../scripts/ui.js';

function observeRise(root) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
        // drop the stagger delay once revealed so hover effects respond instantly
        setTimeout(() => { e.target.style.transitionDelay = ''; }, 1500);
      }
    });
  }, { threshold: 0.1 });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll('.rise').forEach((el) => io.observe(el));
  }));
}

export default function decorate(block) {
  const rows = [...block.children];
  let cardStart = 0;
  let headingEl = null;
  let descEl = null;

  const isSparseCells = (row) => [...row.children].slice(1).every((c) => !c.textContent.trim());

  // First cell has a heading and other cells are empty → section heading row
  if (rows[0] && isSparseCells(rows[0]) && rows[0].children[0]?.querySelector('h1,h2,h3,h4,h5,h6')) {
    headingEl = rows[0].children[0].querySelector('h1,h2,h3,h4,h5,h6');
    cardStart = 1;
  }

  // Next row: first cell has text, other cells empty, no heading → description row
  if (cardStart === 1 && rows[1] && isSparseCells(rows[1]) && !rows[1].children[0]?.querySelector('h1,h2,h3,h4,h5,h6')) {
    descEl = rows[1].children[0]?.querySelector('p') || rows[1].children[0];
    cardStart = 2;
  }

  const cards = rows.slice(cardStart).map((row) => {
    const cells = [...row.children];
    const title = cells[0]?.querySelector('h1,h2,h3,h4,p,strong')?.textContent.trim()
      || cells[0]?.textContent.trim() || '';
    const desc = cells[1]?.textContent.trim() || '';
    const linkEl = cells[2]?.querySelector('a[href]') || row.querySelector('a[href]');
    return {
      title, desc, href: linkEl?.href || '#', linkText: linkEl?.textContent.trim() || 'Learn more',
    };
  }).filter((c) => c.title);

  block.textContent = '';

  if (headingEl || descEl) {
    const header = document.createElement('div');
    header.className = 'resources-heading rise';
    if (headingEl) header.append(headingEl);
    if (descEl) header.append(descEl);
    block.append(header);
  }

  const grid = document.createElement('div');
  grid.className = 'resources-grid';

  cards.forEach(({
    title, desc, href, linkText,
  }, i) => {
    const card = document.createElement('div');
    card.className = 'resources-card arrow-trigger rise';
    card.style.transitionDelay = `${i * 100}ms`;
    card.innerHTML = `
      <div class="resources-card-body">
        <h3>${title}</h3>
        <p>${desc}</p>
        <a href="${href}" class="resources-link"><span>${linkText}</span></a>
      </div>`;
    card.querySelector('.resources-link').append(createArrowCircle());
    grid.append(card);
  });

  block.append(grid);
  block.closest('.section')?.classList.add('resources-container');
  observeRise(block);
}
