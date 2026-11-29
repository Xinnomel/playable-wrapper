const form = document.querySelector('form');
const input = document.querySelector('#game-url');
const choose = document.querySelector('#choose');
const statusLine = document.querySelector('#status');
const controls = document.querySelectorAll('button, input');

function show(message, error = false) {
  statusLine.textContent = message;
  statusLine.classList.toggle('error', error);
}

async function install(method) {
  controls.forEach((control) => { control.disabled = true; });
  show(method === 'download' ? 'Starting download…' : 'Choose a game folder…');
  try {
    const result = await window.setup.install(method, input.value);
    show(result.error || (result.installed ? 'Starting the game…' : ''), !!result.error);
    if (result.installed) return;
  } catch {
    show('Setup could not complete. Try again.', true);
  }
  controls.forEach((control) => { control.disabled = false; });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void install('download');
});
choose.addEventListener('click', () => void install('folder'));
window.setup.onProgress(show);
