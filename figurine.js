(() => {
  const players = [
    { name: 'ELGATO', number: 77, photo: 'el-gato' },
    { name: 'Tom', number: 11, photo: 'tom' },
    { name: 'Kappa', number: 8, photo: 'kappa' },
    { name: 'Edwin', number: 9, photo: 'edwin-rete' },
    { name: 'Gano', number: 5, photo: 'gano' }
  ];
  const now = new Date();
  const month = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit' }).format(now);
  const monthlyPlayers = {
    '2026-11': { name: 'Karim', photo: 'karim', message: 'Premio riscattato, il giocatore del mese che segna più autogol' }
  };
  const featured = monthlyPlayers[month] || (month === '2026-12' ? { name: 'Stemma Gemina FC', photo: 'stemma', message: 'Hai sbloccato la figurina speciale del club!' } : null);
  const edition = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }).format(now);
  const key = 'gemina-figurina-' + month;
  const start = document.querySelector('#inizia-memory');
  const board = document.querySelector('#memory-campo');
  const status = document.querySelector('#memory-stato');
  const prize = document.querySelector('#memory-premio');
  let first, pairs, timer;
  function textNode(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }
  function showPrize() {
    if (!featured) {
      prize.replaceChildren(textNode('small', edition), textNode('strong', 'Figurina sbloccata'), textNode('p', 'Giocatore in arrivo. Torna qui dopo l’annuncio per scoprire la tua figurina.'));
      prize.hidden = false;
      return;
    }
    const portrait = new Image();
    portrait.src = 'media/' + featured.photo + '.webp';
    portrait.alt = featured.name;
    prize.replaceChildren(portrait, textNode('small', 'Figurina di ' + edition), textNode('strong', featured.name));
    if (featured.message) prize.append(textNode('p', featured.message));
    prize.hidden = false;
  }
  function cover(button, position) {
    const crest = new Image();
    crest.src = 'media/stemma.webp';
    crest.alt = '';
    button.replaceChildren(crest);
    button.setAttribute('aria-label', 'Scopri carta ' + (position + 1));
    button.setAttribute('aria-pressed', 'false');
  }
  function reveal(card) {
    if (timer || card.button.getAttribute('aria-pressed') === 'true') return;
    const {button, player} = card;
    button.replaceChildren(textNode('strong', player.number), textNode('span', player.name));
    button.setAttribute('aria-pressed', 'true');
    button.setAttribute('aria-label', player.name + ', numero ' + player.number);
    if (!first) { first = card; return; }
    const previous = first;
    first = null;
    if (previous.player !== player) {
      status.textContent = 'Carte diverse. Riprova.';
      timer = setTimeout(() => {
        cover(previous.button, previous.position);
        cover(button, card.position);
        timer = null;
      }, 1100);
      return;
    }
    pairs++;
    status.textContent = 'Coppie trovate: ' + pairs + ' su 3.';
    if (pairs === 3) {
      showPrize();
      status.textContent = featured ? 'Hai sbloccato la figurina di ' + featured.name + '!' : 'Memory completato!';
      try { localStorage.setItem(key, '1'); } catch { /* Available for this visit. */ }
    }
  }
  function play() {
    clearTimeout(timer);
    timer = null;
    first = null;
    pairs = 0;
    board.replaceChildren();
    const available = [...players];
    const selected = [];
    while (selected.length < 3) selected.push(available.splice(Math.floor(Math.random() * available.length), 1)[0]);
    const deck = [...selected, ...selected];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    deck.forEach((player, position) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'memory-carta';
      cover(button, position);
      button.addEventListener('click', () => reveal({player, position, button}));
      board.append(button);
    });
    status.textContent = 'Scegli la prima carta.';
    start.textContent = 'Ricomincia';
    board.firstElementChild.focus();
  }
  start.addEventListener('click', play);
  try { if (localStorage.getItem(key) === '1') showPrize(); } catch { /* Storage optional. */ }
})();