🌐 **Lingua / Language:** [🇮🇹 Italiano](#italiano) · [🇬🇧 English](#english)

---

<a id="italiano"></a>

# <img src="icons/icon48.png" alt="" width="32"> LinkedIn Automation – Estensione per Chrome

Estensione minimale che automatizza tre operazioni su LinkedIn, usando la sessione già aperta nel browser:

- **Aggiungi collegamenti**: invia richieste ai profili suggeriti nella tua rete, fino al numero che scegli tu.
- **Non seguire i follower**: smette di seguire chi ti segue e che segui anche tu.
- **Non seguire più nessuno**: smette di seguire tutti i profili che segui.

## Requisiti

- Google Chrome 123 o superiore.
- Un account LinkedIn con l'accesso già effettuato nel browser.
- LinkedIn impostato in **italiano**: l'estensione riconosce i pulsanti dal loro testo.

## Installazione

1. Scarica la repository (**Code → Download ZIP**) ed estraila, oppure clonala.
2. Apri `chrome://extensions` in Chrome.
3. Attiva la **Modalità sviluppatore** in alto a destra.
4. Clicca **Carica estensione non pacchettizzata** e scegli la cartella dell'estensione.

## Utilizzo

1. Clicca l'icona dell'estensione e scegli l'operazione.
2. Per i collegamenti, imposta quanti aggiungerne (da 1 a 999). Puoi cambiare il numero anche a operazione in corso.
3. Clicca **Avvia**: si apre una nuova scheda di LinkedIn e l'operazione parte da sola.

L'avanzamento è visibile nella pagina, nel popup e sull'icona. Puoi interrompere in ogni momento con **Ferma**. Tieni visibile la scheda di LinkedIn: Chrome rallenta quelle in secondo piano.

## Come si comporta

- Attende una pausa casuale tra un'azione e l'altra: 3–5 secondi per gli inviti, 2–4 per gli unfollow. I valori si modificano all'inizio di `content.js`.
- Conta solo le azioni di cui la pagina mostra l'effetto.
- Si ferma da sola se LinkedIn non accetta più azioni, se cambi pagina o se chiudi la scheda.

## Privacy

L'estensione non raccoglie né invia dati e non legge password o cookie. Funziona solo su `www.linkedin.com` e salva nel browser soltanto le tue preferenze e lo stato dell'operazione in corso.

## Avvertenze

L'automazione è in contrasto con i termini di servizio di LinkedIn e può portare a limitazioni o alla sospensione dell'account. Le due operazioni di rimozione non hanno un limite e non si possono annullare in blocco. L'uso è a proprio rischio. Questo progetto non è affiliato a LinkedIn.

---

<a id="english"></a>

# <img src="icons/icon48.png" alt="" width="32"> LinkedIn Automation – Chrome Extension

A minimal extension that automates three operations on LinkedIn, using the session already open in your browser:

- **Aggiungi collegamenti** (add connections): sends requests to the profiles suggested in your network, up to the number you choose.
- **Non seguire i follower** (unfollow followers): unfollows people who follow you and whom you also follow.
- **Non seguire più nessuno** (unfollow everyone): unfollows every profile you follow.

## Requirements

- Google Chrome 123 or higher.
- A LinkedIn account already signed in to in the browser.
- LinkedIn set to **Italian**: the extension recognizes buttons by their text. The extension's interface is in Italian too.

## Installation

1. Download the repository (**Code → Download ZIP**) and extract it, or clone it.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** in the top right corner.
4. Click **Load unpacked** and choose the extension folder.

## Usage

1. Click the extension icon and choose the operation.
2. For connections, set how many to add (1 to 999). You can change the number while the operation is running.
3. Click **Avvia** (start): a new LinkedIn tab opens and the operation starts by itself.

Progress is shown on the page, in the popup and on the icon. You can stop at any time with **Ferma** (stop). Keep the LinkedIn tab visible: Chrome slows down background tabs.

## How It Behaves

- It waits for a random pause between actions: 3–5 seconds for invitations, 2–4 for unfollows. These values can be changed at the top of `content.js`.
- It only counts actions whose effect is visible on the page.
- It stops by itself if LinkedIn no longer accepts actions, if you change page or if you close the tab.

## Privacy

The extension does not collect or send data and does not read passwords or cookies. It only runs on `www.linkedin.com` and only saves your preferences and the state of the current operation in the browser.

## Warnings

Automation is contrary to LinkedIn's terms of service and can lead to account restrictions or suspension. The two unfollow operations have no limit and cannot be undone in bulk. Use it at your own risk. This project is not affiliated with LinkedIn.
