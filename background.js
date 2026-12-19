// Conserva lo stato dell'operazione in corso: sopravvive alle ricariche della pagina
// e viene azzerato alla chiusura del browser.

const PAGINE = {
  collega: 'https://www.linkedin.com/mynetwork/grow/',
  followers: 'https://www.linkedin.com/mynetwork/network-manager/people-follow/followers/',
  following: 'https://www.linkedin.com/mynetwork/network-manager/people-follow/following/'
};

// Le modifiche allo stato vengono eseguite una alla volta
let coda = Promise.resolve();
const inCoda = (fn) => {
  const risultato = coda.then(fn);
  coda = risultato.catch(() => {});
  return risultato;
};

const leggi = async () => (await chrome.storage.session.get('job')).job;

const salva = async (job) => {
  await chrome.storage.session.set({ job });
  await chrome.action.setBadgeBackgroundColor({ color: job.attivo ? '#7C3AED' : job.errore ? '#DC2626' : '#16A34A' });
  await chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
  await chrome.action.setBadgeText({ text: job.attivo ? String(job.conteggio) : job.errore ? '!' : '✓' });
};

const termina = (job, stato, errore = false) => salva({ ...job, attivo: false, stato, errore });

const azioni = {
  async avvia({ modo, max }) {
    if (!PAGINE[modo] || (await leggi())?.attivo) return;
    const tab = await chrome.tabs.create({ url: PAGINE[modo], active: true });
    await salva({
      id: crypto.randomUUID(), tabId: tab.id, modo, max, url: PAGINE[modo],
      attivo: true, errore: false, conteggio: 0, ricariche: 0, stato: 'Apro LinkedIn…'
    });
  },

  async ferma() {
    const job = await leggi();
    if (!job?.attivo) return;
    await termina(job, 'Fermato');
    chrome.tabs.sendMessage(job.tabId, { tipo: 'ferma' }).catch(() => {});
  },

  // Il numero di collegamenti si può cambiare anche a operazione in corso
  async cambiaMax({ max }) {
    const job = await leggi();
    if (job?.attivo && job.modo === 'collega') await salva({ ...job, max });
  },

  // Una pagina LinkedIn si è caricata: c'è un'operazione per questa scheda?
  async pronto(_, sender) {
    const job = await leggi();
    return job?.attivo && job.tabId === sender.tab?.id ? job : null;
  },

  async aggiorna({ id, dati }) {
    const job = await leggi();
    if (!job?.attivo || job.id !== id) return null;
    const nuovo = { ...job, ...dati };
    await salva(nuovo);
    return nuovo;
  },

  async fine({ id, stato, errore }) {
    const job = await leggi();
    if (job?.attivo && job.id === id) await termina(job, stato, errore);
  }
};

chrome.runtime.onMessage.addListener((msg, sender, rispondi) => {
  if (!Object.hasOwn(azioni, msg?.tipo)) return;
  inCoda(() => azioni[msg.tipo](msg, sender)).then(
    (r) => rispondi(r ?? null),
    (e) => { console.error(e); rispondi(null); }
  );
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => inCoda(async () => {
  const job = await leggi();
  if (job?.attivo && job.tabId === tabId) await termina(job, 'Scheda chiusa');
}));
