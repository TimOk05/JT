const menuButton = document.querySelector('.menu-button');
const navigation = document.querySelector('#main-nav');
const mobile = matchMedia('(max-width: 700px)');

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.firstChild.textContent = open ? 'Close ' : 'Menu ';
  navigation.hidden = mobile.matches && !open;
}

function syncMenu() {
  setMenu(false);
  menuButton.hidden = !mobile.matches;
}

menuButton.addEventListener('click', () => setMenu(navigation.hidden));
navigation.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!mobile.matches || !link) return;
  setMenu(false);
  const section = document.querySelector(link.hash);
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobile.matches && !navigation.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});
mobile.addEventListener('change', syncMenu);
syncMenu();

const scene = document.querySelector('#clip-scene');
const panels = [...scene.querySelectorAll('[data-clip]')];
const replay = scene.querySelector('.replay');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let currentPasses = [];

function clearReveal() {
  for (const animation of currentPasses) animation.cancel();
  currentPasses = [];
  for (const panel of panels) {
    panel.classList.remove('is-revealing');
    for (const strip of panel.querySelectorAll('.photo-strip')) strip.remove();
  }
}

function polygon(top, bottom, sweep) {
  return `polygon(0 ${top - 6}%, ${sweep}% ${top + 8}%, ${sweep}% ${bottom + 8}%, 0 ${bottom - 6}%)`;
}

function playReveal() {
  clearReveal();
  if (reducedMotion.matches) return;
  const passes = 6;
  for (const [panelIndex, panel] of panels.entries()) {
    const original = panel.querySelector('img');
    panel.classList.add('is-revealing');
    for (let index = 0; index < passes; index++) {
      const strip = original.cloneNode();
      strip.className = 'photo-strip';
      strip.alt = '';
      strip.setAttribute('aria-hidden', 'true');
      panel.append(strip);
      const top = -14 + index * 22;
      const bottom = index === passes - 1 ? 108 : top + 22.2;
      const animation = strip.animate([
        { clipPath: polygon(top, bottom, 1), transform: 'translateX(-11%)' },
        { clipPath: polygon(top, bottom, 70), transform: 'translateX(1.4%)', offset: 0.63 },
        { clipPath: polygon(top, bottom, 100), transform: 'translateX(0)' }
      ], {
        duration: 540,
        delay: index * 54 + panelIndex * 130,
        easing: 'cubic-bezier(.2,.68,.26,1)',
        fill: 'both'
      });
      currentPasses.push(animation);
    }
  }
  const run = currentPasses;
  Promise.allSettled(run.map(animation => animation.finished)).then(() => {
    if (run === currentPasses) clearReveal();
  });
}

function syncMotion() {
  replay.hidden = reducedMotion.matches;
  if (reducedMotion.matches) clearReveal();
}

reducedMotion.addEventListener('change', syncMotion);
replay.addEventListener('click', playReveal);
syncMotion();

const sceneObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  sceneObserver.disconnect();
  const photos = panels.map(panel => panel.querySelector('img').decode());
  Promise.all(photos).then(playReveal, () => {});
}, { threshold: .35 });
sceneObserver.observe(scene);

const workViewer = document.querySelector('#work-viewer');
const workLinks = [...document.querySelectorAll('[data-work]')];
const workImage = document.querySelector('#work-image');
const workCaption = document.querySelector('#work-caption');
const workCount = document.querySelector('#work-count');
let currentPhoto = 0;

function showWork(index) {
  currentPhoto = (index + workLinks.length) % workLinks.length;
  const link = workLinks[currentPhoto];
  workImage.src = link.href;
  workImage.alt = link.querySelector('img').alt;
  workCaption.textContent = link.nextElementSibling.textContent;
  workCount.textContent = `${currentPhoto + 1} of ${workLinks.length}`;
}

for (const [index, link] of workLinks.entries()) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showWork(index);
    workViewer.showModal();
  });
}

for (const button of workViewer.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => showWork(currentPhoto + Number(button.dataset.step)));
}
workViewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showWork(currentPhoto + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});

const enquiry = document.querySelector('#enquiry-form');
const cut = document.querySelector('#cut');
const idea = document.querySelector('#style-idea');
const preview = document.querySelector('#enquiry-preview');
const draft = document.querySelector('#draft-text');
const copyStatus = document.querySelector('#copy-status');

for (const serviceLink of document.querySelectorAll('[data-service]')) {
  serviceLink.addEventListener('click', () => {
    cut.value = serviceLink.dataset.service;
    cut.focus({ preventScroll: true });
  });
}

idea.addEventListener('input', () => idea.setCustomValidity(''));
enquiry.addEventListener('submit', event => {
  event.preventDefault();
  const style = idea.value.trim();
  if (!style) {
    idea.setCustomValidity('Add a few words about the cut you have in mind.');
    idea.reportValidity();
    return;
  }
  const time = enquiry.elements.preferredDay.value.trim();
  draft.value = [
    'Hi JT, have you got any availability at HQ London?',
    `Service: ${cut.value}`,
    `What I have in mind: ${style}`,
    time && `Best day for me: ${time}`,
    'Cheers!'
  ].filter(Boolean).join('\n\n');
  copyStatus.textContent = '';
  preview.showModal();
});

document.querySelector('#copy-draft').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(draft.value);
    copyStatus.textContent = 'Copied. Nothing has been sent.';
  } catch {
    draft.focus();
    draft.select();
    copyStatus.textContent = 'Copy the selected text to save your draft.';
  }
});

for (const dialog of [workViewer, preview]) {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
}
enquiry.hidden = false;
