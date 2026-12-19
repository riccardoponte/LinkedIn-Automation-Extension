const $ = (id) => document.getElementById(id);
const TITOLI = { collega: 'Collegamenti aggiunti', followers: 'Follow rimossi', following: 'Follow rimossi' };
const invia = (msg) => chrome.runtime.sendMessage(msg);
const modo = () => document.querySelector('[name=modo]:checked').value;

const leggiMax = () => {
  const n = Math.min(999, Math.max(1, Math.round(Number($('max').value)) || 1));
  $('max').value = n;
  return n;
};
const salvaMax = () => {
  const max = leggiMax();
  chrome.storage.local.set({ max });
  invia({ tipo: 'cambiaMax', max });
};

const disegna = (job) => {
  const attivo = !!job?.attivo;
  const conQuanti = attivo ? job.modo === 'collega' : modo() === 'collega';
  $('scelta').hidden = attivo;
  $('corso').hidden = !attivo;

  // Il selettore del numero resta disponibile anche a operazione in corso
  if (attivo) $('quantiCorso').append($('quanti'));
  else document.querySelector('.voce').after($('quanti'));
  $('quanti').hidden = !conQuanti;

  if (attivo) {
    $('titolo').textContent = TITOLI[job.modo];
    $('numero').textContent = job.modo === 'collega' ? `${job.conteggio} / ${job.max}` : job.conteggio;
    $('barra').hidden = job.modo !== 'collega';
    $('barra').max = job.max;
    $('barra').value = job.conteggio;
  }
  $('stato').hidden = !job;
  $('stato').className = job?.errore ? 'errore' : '';
  if (job) $('stato').textContent = attivo ? job.stato : `${job.stato}. ${TITOLI[job.modo]}: ${job.conteggio}`;
};

let job;
$('scelta').addEventListener('change', (e) => {
  if (e.target.name !== 'modo') return;
  chrome.storage.local.set({ modo: modo() });
  disegna(job);
});
$('scelta').addEventListener('submit', (e) => {
  e.preventDefault();
  salvaMax();
  invia({ tipo: 'avvia', modo: modo(), max: leggiMax() });
});
$('max').addEventListener('change', salvaMax);
$('quanti').addEventListener('click', (e) => {
  const passo = Number(e.target.dataset.passo);
  if (!passo) return;
  const n = leggiMax();
  // Da 1 si passa a 10, poi di 10 in 10
  $('max').value = n === 1 && passo > 0 ? 10 : n + passo;
  salvaMax();
});
$('ferma').addEventListener('click', () => invia({ tipo: 'ferma' }));

chrome.storage.session.onChanged.addListener((c) => { if (c.job) disegna(job = c.job.newValue); });

(async () => {
  const [locale, sessione] = await Promise.all([
    chrome.storage.local.get({ max: 100, modo: 'collega' }),
    chrome.storage.session.get('job')
  ]);
  job = sessione.job;
  $('max').value = job?.attivo ? job.max : locale.max;
  document.querySelector(`[name=modo][value=${locale.modo}]`).checked = true;
  if (!job?.attivo) chrome.action.setBadgeText({ text: '' });
  disegna(job);
})();
