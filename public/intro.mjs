const theater = document.querySelector('#intro');
const film = theater.querySelector('video');
const message = theater.querySelector('#intro-message');
const play = theater.querySelector('#intro-play');
const skip = theater.querySelector('#intro-close');
const background = document.querySelectorAll('.site-header, .site-content, .skip-link');
let previousFocus;
let attempt = 0;

function prompt(text, label) {
  message.querySelector('p').textContent = text;
  play.textContent = label;
  message.hidden = false;
}

async function start() {
  const current = ++attempt;
  message.hidden = true;
  if (!film.hasAttribute('src') || film.error) film.src = './intro.mp4';
  film.muted = false;
  try {
    await film.play();
  } catch (error) {
    if (current !== attempt || error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError') {
      prompt('Город мечты', 'Смотреть со звуком');
    } else {
      prompt('Не удалось загрузить вступление. Можно перейти к игре.', 'Попробовать снова');
    }
  }
}

export function showIntro(entering = false) {
  if (!theater.hidden) return;
  previousFocus = document.activeElement;
  background.forEach(element => { element.inert = true; });
  theater.hidden = false;
  skip.textContent = entering ? 'Пропустить' : 'Закрыть';
  skip.focus({ preventScroll: true });
  start();
  // Browsers without the Fullscreen API still get the full viewport player.
  if (document.fullscreenEnabled && !document.fullscreenElement) {
    theater.requestFullscreen().catch(() => {});
  }
}

export function closeIntro() {
  if (theater.hidden) return;
  attempt++;
  film.pause();
  film.removeAttribute('src');
  film.load();
  if (document.fullscreenElement === theater) document.exitFullscreen().catch(() => {});
  theater.hidden = true;
  background.forEach(element => { element.inert = false; });
  const target = previousFocus?.isConnected ? previousFocus : document.querySelector('.brand');
  target?.focus({ preventScroll: true });
}

play.addEventListener('click', start);
skip.addEventListener('click', closeIntro);
film.addEventListener('ended', closeIntro);
film.addEventListener('playing', () => { message.hidden = true; });
film.addEventListener('error', () => {
  if (!theater.hidden && film.hasAttribute('src')) prompt('Не удалось загрузить вступление. Можно перейти к игре.', 'Попробовать снова');
});
theater.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeIntro();
});
window.addEventListener('pagehide', closeIntro);
