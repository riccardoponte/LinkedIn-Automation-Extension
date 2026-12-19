(async () => {
  // --- CONFIGURAZIONE (stessi valori degli script originali) ---
  const SECONDO = 1000;
  const PAUSA_INVITI = [3, 5];        // Secondi tra due inviti
  const PAUSA_UNFOLLOW = [2, 4];      // Secondi tra due unfollow
  const MAX_RICARICHE = 5;            // Ricariche massime quando non si trovano nuovi profili
  const MAX_STALLI = 6;               // Tentativi a vuoto prima di ricaricare
  const MAX_SCROLL_INIZIALE = 15;     // Scroll per raggiungere i suggerimenti
  const MAX_TENTATIVI_FONDO = 3;      // Attese a fondo lista
  const MAX_FALLIMENTI = 3;           // Clic consecutivi senza effetto prima di fermarsi

  const invia = (msg) => chrome.runtime.sendMessage(msg);

  let job = await invia({ tipo: 'pronto' }).catch(() => null);
  if (!job) return;

  // --- CONTROLLO DELL'ESECUZIONE ---
  class Stop extends Error {
    constructor(stato, errore = false) { super(stato || ''); this.stato = stato; this.errore = errore; }
  }

  let fermato = false;
  let sveglia = () => {};
  const ferma = () => { fermato = true; sveglia(); };
  chrome.runtime.onMessage.addListener((msg) => { if (msg?.tipo === 'ferma') ferma(); });

  const percorso = (url) => new URL(url).pathname.replace(/\/$/, '');
  const inPagina = () => percorso(location.href) === percorso(job.url);

  const controlla = () => {
    if (fermato) throw new Stop();
    if (!inPagina()) throw new Stop('Fermato: hai cambiato pagina', true);
  };

  const attendi = async (secondi) => {
    await new Promise((ok) => { sveglia = ok; setTimeout(ok, secondi * SECONDO); });
    controlla();
  };
  const pausa = (min, max) => attendi(Math.floor(Math.random() * (max - min + 1) + min));

  const attendiChe = async (condizione, secondi = 4) => {
    for (let i = 0; i < secondi * 4; i++) {
      const r = condizione();
      if (r) return r;
      await attendi(0.25);
    }
    return condizione();
  };

  const aggiorna = async (dati) => {
    job = await invia({ tipo: 'aggiorna', id: job.id, dati });
    if (!job) throw new Stop();
    mostra();
  };

  const ricarica = async (dati) => {
    await aggiorna({ ...dati, stato: 'Ricarico la pagina…' });
    location.reload();
    await new Promise(() => {}); // Si riprende dopo il caricamento
  };

  // --- RIQUADRO NELLA PAGINA ---
  const ospite = document.createElement('div');
  ospite.style.cssText = 'all:initial;position:fixed;left:20px;bottom:20px;z-index:2147483647';
  const ombra = ospite.attachShadow({ mode: 'closed' });
  ombra.innerHTML = `
    <style>
      div { display:flex; align-items:center; gap:12px; padding:8px 8px 8px 16px; border-radius:999px;
            background:#1d2226; color:#fff; font:14px/1.3 system-ui,sans-serif; box-shadow:0 4px 16px #0005 }
      b { font-variant-numeric:tabular-nums }
      button { border:0; border-radius:999px; padding:7px 14px; background:#fff; color:#1d2226; font:600 13px system-ui,sans-serif; cursor:pointer }
      button:focus-visible { outline:2px solid #70b5f9; outline-offset:2px }
    </style>
    <div role="status"><b></b><span></span><button type="button">Ferma</button></div>`;
  const [elNumero, elStato, elFerma] = ['b', 'span', 'button'].map((s) => ombra.querySelector(s));
  elFerma.onclick = () => { invia({ tipo: 'ferma' }).catch(() => {}); ferma(); };
  const mostra = () => {
    elNumero.textContent = job.modo === 'collega' ? `${job.conteggio}/${job.max}` : job.conteggio;
    elStato.textContent = job.stato;
  };
  document.documentElement.append(ospite);
  mostra();

  // --- LETTURA DELLA PAGINA ---
  // LinkedIn mostra alcuni popup dentro shadow DOM: cerchiamo anche lì
  const radici = (radice = document, trovate = [radice]) => {
    for (const el of radice.querySelectorAll('*')) {
      if (el.shadowRoot) { trovate.push(el.shadowRoot); radici(el.shadowRoot, trovate); }
    }
    return trovate;
  };
  const testo = (el) => el.innerText.trim();
  const visibile = (el) => el.isConnected && el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0;
  const pulsanti = (filtro) => radici().flatMap((r) => [...r.querySelectorAll('button')]).filter((b) => filtro(testo(b)) && visibile(b));
  const pulsanteCon = (...frasi) => pulsanti((t) => frasi.some((f) => t.toLowerCase().includes(f.toLowerCase())))[0];
  const appare = (frase) => radici().some((r) =>
    r === document ? document.body.innerText.includes(frase) : [...r.children].some((el) => el.innerText?.includes(frase)));

  // Alcune pagine scorrono in un contenitore interno invece che nella finestra
  const contenitore = () => {
    const interno = [...document.querySelectorAll('main, main *, body > *, #root, #workspace')].find((el) =>
      el.clientHeight > innerHeight / 2 && el.scrollHeight > el.clientHeight + 50 &&
      /auto|scroll/.test(getComputedStyle(el).overflowY));
    return interno || document.scrollingElement;
  };
  const scorri = async (px) => {
    const el = contenitore();
    const prima = el.scrollTop;
    el.scrollBy({ top: px, behavior: 'instant' });
    await pausa(1, 2);
    return el.scrollTop !== prima;
  };

  const elaborati = new WeakSet();
  let fallimenti = 0;
  const esito = async (riuscito) => {
    if (riuscito) {
      fallimenti = 0;
      await aggiorna({ conteggio: job.conteggio + 1, stato: 'In corso…' });
    } else if (++fallimenti >= MAX_FALLIMENTI) {
      throw new Stop('Fermato: LinkedIn non accetta altre azioni, forse hai raggiunto un limite', true);
    }
  };

  // --- AGGIUNGI COLLEGAMENTI ---
  const daCollegare = () => pulsanti((t) =>
    t.includes('Collegati') && !t.includes('Segui') && !t.includes('Messaggio') && !t.includes('In sospeso')
  ).filter((b) => !elaborati.has(b));

  const raggiungiSuggerimenti = async () => {
    await aggiorna({ stato: 'Cerco i suggerimenti…' });
    await pausa(2, 3);
    for (let i = 0; i < MAX_SCROLL_INIZIALE && !daCollegare().length; i++) await scorri(900);
  };

  const collega = async () => {
    await raggiungiSuggerimenti();
    let stalli = 0;

    while (job.conteggio < job.max) {
      const trovati = daCollegare();
      stalli = trovati.length ? 0 : stalli + 1;

      for (const btn of trovati) {
        if (job.conteggio >= job.max) break;
        if (!visibile(btn)) continue;

        btn.scrollIntoView({ block: 'center', behavior: 'instant' });
        await pausa(1, 2);
        if (!btn.isConnected || !testo(btn).includes('Collegati')) continue;

        elaborati.add(btn);
        btn.click();
        await pausa(1, 2);
        pulsanteCon('Invia senza nota', 'Invia ora')?.click();

        const inviato = await attendiChe(() => !btn.isConnected || !testo(btn).includes('Collegati'));
        if (appare('Impossibile inviare')) throw new Stop('Fermato: LinkedIn ha bloccato temporaneamente gli inviti', true);
        await esito(inviato);
        if (job.conteggio < job.max) await pausa(...PAUSA_INVITI);
      }
      if (job.conteggio >= job.max) break;

      if (stalli >= MAX_STALLI) {
        if (job.ricariche >= MAX_RICARICHE) throw new Stop('Terminato: nessun altro profilo da aggiungere');
        await ricarica({ ricariche: job.ricariche + 1 });
      }
      const altro = pulsanteCon('Carica altro', 'Mostra altro');
      if (altro) {
        altro.scrollIntoView({ block: 'center', behavior: 'instant' });
        await pausa(1, 2);
        altro.click();
        await pausa(2, 3);
      } else {
        await scorri(900);
      }
    }
  };

  // --- RIMUOVI FOLLOW ---
  const unfollow = async () => {
    const soloFollower = job.modo === 'followers';
    await aggiorna({ stato: 'Carico la lista…' });
    await pausa(3, 4);
    let fondo = 0;

    while (true) {
      // I tab in alto hanno gli stessi testi dei pulsanti, quindi vanno esclusi
      const btn = pulsanti((t) => t === 'Già segui' || (soloFollower && t === 'Segui')).find((b) =>
        !elaborati.has(b) && b.getAttribute('role') !== 'tab' && !b.closest('[role="tablist"]'));

      if (btn) {
        // Tra i follower, il primo "Segui" indica che i profili seguiti sono finiti
        if (testo(btn) === 'Segui') return;
        fondo = 0;
        btn.scrollIntoView({ block: 'center', behavior: 'instant' });
        await pausa(1, 2);
        if (!btn.isConnected || testo(btn) !== 'Già segui') continue;

        elaborati.add(btn);
        btn.click();
        const conferma = await attendiChe(() => pulsanteCon('Smetti di seguire'));
        if (conferma) {
          await pausa(1, 2);
          conferma.click();
        }
        await esito(await attendiChe(() => !btn.isConnected || testo(btn) !== 'Già segui'));
        await pausa(...PAUSA_UNFOLLOW);
        continue;
      }

      const altro = fondo < MAX_TENTATIVI_FONDO && pulsanteCon('Mostra altri risultati', 'Carica altro');
      if (altro) {
        fondo++;
        altro.click();
        await pausa(2, 3);
        continue;
      }
      if (await scorri(600)) continue;
      if (++fondo < MAX_TENTATIVI_FONDO) continue;

      // Fine lista: nella pagina "Già segui" ricarichiamo finché non resta nessuno
      if (soloFollower || job.conteggioRicarica === job.conteggio) return;
      await ricarica({ conteggioRicarica: job.conteggio });
    }
  };

  // --- AVVIO ---
  try {
    if (!inPagina()) {
      if (/^\/(login|uas|authwall|signup|checkpoint)/.test(location.pathname)) {
        await aggiorna({ attesaLogin: true, stato: 'Accedi a LinkedIn per continuare' });
        return;
      }
      if (!job.attesaLogin) controlla();
      await aggiorna({ attesaLogin: false });
      location.assign(job.url);
      return;
    }
    if (document.documentElement.lang && !document.documentElement.lang.startsWith('it')) {
      throw new Stop('Imposta LinkedIn in italiano e riprova', true);
    }
    await (job.modo === 'collega' ? collega() : unfollow());
    throw new Stop('Completato');
  } catch (e) {
    if (e instanceof Stop) {
      if (e.stato) await invia({ tipo: 'fine', id: job.id, stato: e.stato, errore: e.errore }).catch(() => {});
    } else {
      console.error('[LinkedIn Automation]', e);
      await invia({ tipo: 'fine', id: job?.id, stato: 'Errore imprevisto, riprova', errore: true }).catch(() => {});
    }
    elStato.textContent = e.stato || (e instanceof Stop ? 'Fermato' : 'Errore imprevisto, riprova');
    elFerma.textContent = 'Chiudi';
    elFerma.onclick = () => ospite.remove();
  }
})();
