import { qa, reduceMotion } from '../lib/dom';

export function initReveal(): void {
  const els = qa('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion()) {
    els.forEach((node) => node.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
  els.forEach((node) => io.observe(node));
}

export function markJs(): void {
  document.documentElement.classList.add('js');
}
