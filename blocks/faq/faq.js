import { createIntro, extractIntro, revealOnScroll } from '../../scripts/ui.js';

/**
 * FAQ accordion.
 * Optional intro: one-cell row with a heading, then an optional one-cell text row.
 * Each question is a row: | question | answer |
 * The answer keeps its formatting (links, lists, bold).
 */
export default function decorate(block) {
  const introData = extractIntro(block);
  const items = [...block.children].map((row) => {
    const [questionCell, answerCell] = row.children;
    return {
      question: questionCell?.textContent.trim() || '',
      answerNodes: answerCell ? [...answerCell.childNodes] : [],
    };
  }).filter((i) => i.question);

  block.textContent = '';

  const layout = document.createElement('div');
  layout.className = 'faq-layout';

  const intro = createIntro(introData);
  if (intro) layout.append(intro);
  else layout.classList.add('no-intro');

  const list = document.createElement('div');
  list.className = 'faq-list';

  const entries = items.map((item, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'faq-item rise';
    wrap.style.transitionDelay = `${i * 60}ms`;

    const heading = document.createElement('h3');
    heading.className = 'faq-question';
    const button = document.createElement('button');
    button.type = 'button';
    const answerId = `faq-answer-${Math.random().toString(36).slice(2, 8)}-${i}`;
    button.setAttribute('aria-controls', answerId);
    const label = document.createElement('span');
    label.textContent = item.question;
    const icon = document.createElement('span');
    icon.className = 'faq-icon';
    icon.setAttribute('aria-hidden', 'true');
    button.append(label, icon);
    heading.append(button);

    const answer = document.createElement('div');
    answer.className = 'faq-answer';
    answer.id = answerId;
    answer.setAttribute('role', 'region');
    const inner = document.createElement('div');
    inner.className = 'faq-answer-inner';
    item.answerNodes.forEach((node) => inner.append(node));
    answer.append(inner);

    wrap.append(heading, answer);
    list.append(wrap);
    return { wrap, button, answer };
  });

  const setOpen = ({ wrap, button, answer }, open) => {
    wrap.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open);
    answer.inert = !open;
  };

  entries.forEach((entry, i) => {
    setOpen(entry, i === 0);
    entry.button.addEventListener('click', () => setOpen(entry, !entry.wrap.classList.contains('is-open')));
  });

  layout.append(list);
  block.append(layout);
  revealOnScroll(block);
}
