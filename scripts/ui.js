/**
 * Builds the circular arrow used on cards and buttons. It rests pointing
 * up-right (↗); inside a `.arrow-trigger` parent it rotates to point right
 * (→) and fills with the accent colour on hover. See `.arrow-circle` in
 * styles.css.
 * @returns {HTMLSpanElement}
 */
// eslint-disable-next-line import/prefer-default-export
export function createArrowCircle() {
  const span = document.createElement('span');
  span.className = 'arrow-circle';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  return span;
}
