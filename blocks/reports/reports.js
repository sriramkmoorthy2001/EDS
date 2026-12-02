import { createOptimizedPicture } from '../../scripts/aem.js';
import { createArrowCircle } from '../../scripts/ui.js';

const PAGE_SIZE = 8;
const TONE_COUNT = 5;
const LEAVE_MS = 170;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const SORTS = {
  featured: null,
  newest: (a, b) => b.time - a.time,
  oldest: (a, b) => a.time - b.time,
  title: (a, b) => a.report.title.localeCompare(b.report.title),
};

function getLines(bodyCell) {
  const lines = [];
  let buffer = [];
  const flush = () => {
    const wrapper = document.createElement('div');
    buffer.forEach((node) => wrapper.append(node.cloneNode(true)));
    if (wrapper.textContent.trim() || wrapper.querySelector('a')) lines.push(wrapper);
    buffer = [];
  };
  const isBlock = (node) => node.nodeType === Node.ELEMENT_NODE
    && /^(P|H1|H2|H3|H4|H5|H6|DIV)$/.test(node.nodeName);
  const walk = (node) => {
    if (node.nodeName === 'BR') {
      flush();
    } else if (isBlock(node)) {
      flush();
      [...node.childNodes].forEach(walk);
      flush();
    } else {
      buffer.push(node);
    }
  };
  [...bodyCell.childNodes].forEach(walk);
  flush();
  return lines;
}

function parseReportRow(row) {
  const [imageCell, bodyCell] = row.children;
  const picture = imageCell?.querySelector('picture') || null;

  const lines = getLines(bodyCell);
  const [titleLine, ...rest] = lines;
  const title = titleLine?.textContent.trim() || '';

  let date = '';
  let tag = '';
  let link = '';
  let linkText = '';
  const descriptionParts = [];

  rest.forEach((line) => {
    const linkEl = line.querySelector('a[href]');
    const text = line.textContent.trim();
    if (linkEl) {
      link = linkEl.href;
      linkText = linkEl.textContent.trim() || 'View report';
    } else if (/^date:/i.test(text)) {
      date = text.replace(/^date:\s*/i, '');
    } else if (/^tag:/i.test(text)) {
      tag = text.replace(/^tag:\s*/i, '');
    } else if (text) {
      descriptionParts.push(text);
    }
  });

  return {
    title,
    description: descriptionParts.join(' '),
    date,
    tag: tag || 'Uncategorized',
    link,
    linkText: linkText || 'View report',
    picture,
  };
}

/**
 * Writes text into an element, wrapping every occurrence of the (lowercase)
 * query in <mark>. Built from text nodes only, so authored text is never
 * interpreted as HTML.
 */
function setHighlighted(el, text, query) {
  el.textContent = '';
  if (!query) {
    el.textContent = text;
    return;
  }
  const lower = text.toLowerCase();
  let from = 0;
  let idx = lower.indexOf(query, from);
  while (idx !== -1) {
    if (idx > from) el.append(text.slice(from, idx));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(idx, idx + query.length);
    el.append(mark);
    from = idx + query.length;
    idx = lower.indexOf(query, from);
  }
  if (from < text.length) el.append(text.slice(from));
}

function renderCard(report, tone) {
  const li = document.createElement('li');
  li.className = 'reports-card arrow-trigger';

  const makeTag = () => {
    const tagEl = document.createElement('span');
    tagEl.className = 'reports-card-tag';
    tagEl.dataset.tone = tone;
    tagEl.textContent = report.tag;
    return tagEl;
  };

  const imageWrapper = document.createElement('div');
  imageWrapper.className = 'reports-card-image';
  if (report.picture) {
    imageWrapper.append(report.picture, makeTag());
  }
  li.append(imageWrapper);

  const body = document.createElement('div');
  body.className = 'reports-card-body';

  if (!report.picture) body.append(makeTag());

  const titleEl = document.createElement('h3');
  titleEl.textContent = report.title;
  body.append(titleEl);

  let descEl = null;
  if (report.description) {
    descEl = document.createElement('p');
    descEl.className = 'reports-card-description';
    descEl.textContent = report.description;
    body.append(descEl);
  }

  const meta = document.createElement('div');
  meta.className = 'reports-card-meta';
  if (report.date) {
    const dateEl = document.createElement('span');
    dateEl.className = 'reports-card-date';
    dateEl.textContent = report.date;
    meta.append(dateEl);
  }
  if (report.link) {
    const linkEl = document.createElement('a');
    linkEl.className = 'reports-card-link';
    linkEl.href = report.link;
    const linkLabel = document.createElement('span');
    linkLabel.textContent = report.linkText;
    linkEl.append(linkLabel, createArrowCircle());
    meta.append(linkEl);
  }
  body.append(meta);

  li.append(body);
  return { li, titleEl, descEl };
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const core = new Set([1, total]);
  for (let i = Math.max(2, current - 2); i <= Math.min(total - 1, current + 2); i += 1) {
    core.add(i);
  }
  const sorted = [...core].sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, idx) => {
    result.push(p);
    if (idx < sorted.length - 1 && sorted[idx + 1] - p > 1) result.push('…');
  });
  return result;
}

function buildSearch() {
  const wrapper = document.createElement('div');
  wrapper.className = 'reports-search';

  const label = document.createElement('label');
  label.className = 'reports-sr';
  label.htmlFor = 'reports-search-input';
  label.textContent = 'Search reports';

  const input = document.createElement('input');
  input.type = 'search';
  input.id = 'reports-search-input';
  input.placeholder = 'Search reports by title or description…';
  input.autocomplete = 'off';

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'reports-search-clear';
  clear.setAttribute('aria-label', 'Clear search');
  clear.textContent = '×';
  clear.hidden = true;

  const field = document.createElement('div');
  field.className = 'reports-search-field';
  field.append(input, clear);
  wrapper.append(label, field);
  return { wrapper, input, clear };
}

function buildSort() {
  const wrapper = document.createElement('div');
  wrapper.className = 'reports-sort';

  const label = document.createElement('label');
  label.className = 'reports-sr';
  label.htmlFor = 'reports-sort-select';
  label.textContent = 'Sort reports';

  const select = document.createElement('select');
  select.id = 'reports-sort-select';
  [
    ['featured', 'Featured'],
    ['newest', 'Newest first'],
    ['oldest', 'Oldest first'],
    ['title', 'Title A–Z'],
  ].forEach(([value, text]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    select.append(option);
  });

  wrapper.append(label, select);
  return { wrapper, select };
}

export default function decorate(block) {
  const reports = [...block.children].map(parseReportRow).filter((r) => r.title || r.picture);

  block.querySelectorAll('picture > img').forEach((img) => {
    img.closest('picture').replaceWith(
      createOptimizedPicture(img.src, img.alt, false, [{ width: '375' }]),
    );
  });

  block.textContent = '';

  const tags = [...new Set(reports.map((r) => r.tag))];

  const toolbar = document.createElement('div');
  toolbar.className = 'reports-toolbar';

  const search = buildSearch();
  const sort = buildSort();

  const filterWrapper = document.createElement('div');
  filterWrapper.className = 'reports-filters';
  filterWrapper.setAttribute('role', 'group');
  filterWrapper.setAttribute('aria-label', 'Filter reports by tag');

  // sliding pill that glides behind whichever chip is active
  const indicator = document.createElement('span');
  indicator.className = 'reports-filter-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  filterWrapper.append(indicator);

  const chips = [];
  const addChip = (label, tag) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'reports-filter-chip';
    chip.dataset.tag = tag;
    const text = document.createElement('span');
    text.textContent = label;
    const count = document.createElement('span');
    count.className = 'reports-filter-count';
    chip.append(text, count);
    filterWrapper.append(chip);
    chips.push(chip);
    return chip;
  };
  addChip('All', '').classList.add('is-active');
  tags.forEach((t) => addChip(t, t));

  toolbar.append(search.wrapper, filterWrapper, sort.wrapper);

  const summary = document.createElement('p');
  summary.className = 'reports-summary';
  summary.setAttribute('aria-live', 'polite');

  const grid = document.createElement('ul');
  grid.className = 'reports-grid';

  const emptyState = document.createElement('div');
  emptyState.className = 'reports-empty';
  emptyState.hidden = true;
  const emptyText = document.createElement('p');
  emptyText.className = 'reports-empty-text';
  emptyText.textContent = 'No reports match your search.';
  const resetButton = document.createElement('button');
  resetButton.type = 'button';
  resetButton.className = 'reports-reset';
  resetButton.textContent = 'Reset filters';
  emptyState.append(emptyText, resetButton);

  const pagination = document.createElement('nav');
  pagination.className = 'reports-pagination';
  pagination.setAttribute('aria-label', 'Report pages');
  pagination.hidden = true;

  const cards = reports.map((report, order) => ({
    report,
    order,
    time: Date.parse(report.date) || 0,
    refs: renderCard(report, Math.max(0, tags.indexOf(report.tag)) % TONE_COUNT),
  }));

  let activeTag = '';
  let currentPage = 1;
  let leaveTimer = null;

  const moveIndicator = () => {
    const active = chips.find((c) => c.classList.contains('is-active'));
    if (!active || !active.offsetWidth) return;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.height = `${active.offsetHeight}px`;
    indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  };

  const renderPagination = (current, total, onNavigate) => {
    pagination.innerHTML = '';
    if (total <= 1) { pagination.hidden = true; return; }
    pagination.hidden = false;

    const prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'reports-page-btn';
    prev.setAttribute('aria-label', 'Previous page');
    prev.textContent = '‹';
    prev.disabled = current === 1;
    prev.addEventListener('click', () => onNavigate(current - 1));
    pagination.append(prev);

    getPageNumbers(current, total).forEach((page) => {
      if (page === '…') {
        const span = document.createElement('span');
        span.className = 'reports-page-ellipsis';
        span.textContent = page;
        pagination.append(span);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `reports-page-btn${page === current ? ' is-active' : ''}`;
        if (page === current) btn.setAttribute('aria-current', 'page');
        btn.textContent = page;
        btn.addEventListener('click', () => onNavigate(page));
        pagination.append(btn);
      }
    });

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'reports-page-btn';
    next.setAttribute('aria-label', 'Next page');
    next.textContent = '›';
    next.disabled = current === total;
    next.addEventListener('click', () => onNavigate(current + 1));
    pagination.append(next);
  };

  const matchesQuery = ({ report }, query) => !query
    || report.title.toLowerCase().includes(query)
    || report.description.toLowerCase().includes(query)
    || report.tag.toLowerCase().includes(query)
    || report.date.toLowerCase().includes(query);

  // swap the visible cards; the staggered entrance is a CSS animation that
  // restarts every time the cards are re-inserted into the grid
  const render = () => {
    const query = search.input.value.trim().toLowerCase();
    const inQuery = cards.filter((c) => matchesQuery(c, query));
    const filtered = inQuery.filter((c) => !activeTag || c.report.tag === activeTag);

    const sorter = SORTS[sort.select.value];
    if (sorter) filtered.sort(sorter);
    else filtered.sort((a, b) => a.order - b.order);

    chips.forEach((chip) => {
      const n = chip.dataset.tag
        ? inQuery.filter((c) => c.report.tag === chip.dataset.tag).length
        : inQuery.length;
      chip.querySelector('.reports-filter-count').textContent = n;
    });
    moveIndicator();

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * PAGE_SIZE;
    const pageCards = filtered.slice(start, start + PAGE_SIZE);

    grid.innerHTML = '';
    pageCards.forEach(({ report, refs }, i) => {
      setHighlighted(refs.titleEl, report.title, query);
      if (refs.descEl) setHighlighted(refs.descEl, report.description, query);
      refs.li.style.setProperty('--i', i);
      grid.append(refs.li);
    });

    const noun = (n) => `report${n === 1 ? '' : 's'}`;
    if (!filtered.length) {
      summary.textContent = '';
    } else if (filtered.length > PAGE_SIZE) {
      summary.textContent = `Showing ${start + 1}–${start + pageCards.length} of ${filtered.length} ${noun(filtered.length)}`;
    } else if (filtered.length < cards.length) {
      summary.textContent = `Showing ${filtered.length} of ${cards.length} ${noun(cards.length)}`;
    } else {
      summary.textContent = `Showing all ${cards.length} ${noun(cards.length)}`;
    }

    emptyState.hidden = filtered.length > 0;
    renderPagination(currentPage, totalPages, (page) => {
      currentPage = page;
      // eslint-disable-next-line no-use-before-define
      applyFilters();
      block.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // fade the current cards out, then swap and fade the new ones in
  function applyFilters(resetPage = false) {
    if (resetPage) currentPage = 1;
    clearTimeout(leaveTimer);
    if (!grid.children.length || prefersReducedMotion()) {
      render();
      return;
    }
    grid.classList.add('is-leaving');
    leaveTimer = setTimeout(() => {
      render();
      grid.classList.remove('is-leaving');
    }, LEAVE_MS);
  }

  search.input.addEventListener('input', () => {
    search.clear.hidden = !search.input.value;
    applyFilters(true);
  });
  search.clear.addEventListener('click', () => {
    search.input.value = '';
    search.clear.hidden = true;
    search.input.focus();
    applyFilters(true);
  });
  sort.select.addEventListener('change', () => applyFilters(true));

  const setActiveChip = (tag) => {
    activeTag = tag;
    chips.forEach((c) => c.classList.toggle('is-active', c.dataset.tag === tag));
    chips.forEach((c) => c.setAttribute('aria-pressed', c.dataset.tag === tag));
    moveIndicator();
  };
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      setActiveChip(chip.dataset.tag);
      applyFilters(true);
    });
  });
  setActiveChip('');

  // deep links from the landing page: /reports?q=term and /reports?tag=Annual
  const params = new URLSearchParams(window.location.search);
  const queryParam = params.get('q');
  const tagParam = params.get('tag');
  if (queryParam) {
    search.input.value = queryParam;
    search.clear.hidden = false;
  }
  if (tagParam) {
    const match = chips.find((c) => c.dataset.tag.toLowerCase() === tagParam.toLowerCase());
    if (match) setActiveChip(match.dataset.tag);
  }

  resetButton.addEventListener('click', () => {
    search.input.value = '';
    search.clear.hidden = true;
    sort.select.value = 'featured';
    setActiveChip('');
    applyFilters(true);
  });

  render();
  block.append(toolbar, summary, grid, emptyState, pagination);

  // arriving with a search or tag: bring the results into view once the page settles
  if (queryParam || tagParam) {
    setTimeout(() => block.scrollIntoView({ behavior: 'smooth', block: 'start' }), 700);
  }

  // chips are only measurable once attached; keep the pill glued to the
  // active chip through font loads, wrapping and resizes
  moveIndicator();
  requestAnimationFrame(() => {
    moveIndicator();
    indicator.classList.add('is-ready');
  });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(moveIndicator);
    ro.observe(filterWrapper);
    chips.forEach((chip) => ro.observe(chip));
  }

  // hold the first entrance until the grid is actually on screen
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        grid.classList.add('is-visible');
        io.disconnect();
      }
    }, { threshold: 0.05 });
    io.observe(grid);
  } else {
    grid.classList.add('is-visible');
  }
}
