import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
import { createArrowCircle } from '../../scripts/ui.js';

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  // load footer as fragment
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);

  // decorate footer DOM
  block.textContent = '';
  const footer = document.createElement('div');
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  // copyright row with a back-to-top button
  const brand = footer.querySelector('h1, h2, h3, strong')?.textContent.trim();
  const bottom = document.createElement('div');
  bottom.className = 'footer-bottom';
  const copy = document.createElement('p');
  copy.textContent = `© ${new Date().getFullYear()}${brand ? ` ${brand}` : ''}. All rights reserved.`;
  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'footer-top';
  top.append(document.createTextNode('Back to top'), createArrowCircle());
  top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  bottom.append(copy, top);
  footer.append(bottom);

  block.append(footer);
}
