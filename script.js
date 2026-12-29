(() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Orari, sempre con l'ora italiana ---------- */
  const APRE = 18 * 60 + 30, CHIUDE = 23 * 60, RIPOSO = 2; // martedì
  const FESTE = ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-24', '12-25', '12-26', '12-31'];
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const adesso = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).map(x => [x.type, x.value]));
    // data di calendario italiana, tenuta in UTC per fare i conti senza ora legale
    return { data: new Date(Date.UTC(+p.year, p.month - 1, +p.day)), min: +p.hour * 60 + +p.minute };
  };
  const durata = m => {
    const h = Math.floor(m / 60), r = m % 60;
    return [h && (h === 1 ? '1 ora' : h + ' ore'), r && (r === 1 ? '1 minuto' : r + ' minuti')].filter(Boolean).join(' e ');
  };
  const stato = () => {
    const { data, min } = adesso(), g = data.getUTCDay();
    const festivo = i => FESTE.includes(new Date(data.getTime() + i * 864e5).toISOString().slice(5, 10));
    if (festivo(0) && min < CHIUDE) return ['Oggi è festa: chiama per sapere se siamo aperti', false];
    if (g !== RIPOSO && min >= APRE && min < CHIUDE) return ['Aperto ora, chiude tra ' + durata(CHIUDE - min), true];
    if (g !== RIPOSO && min < APRE) return ['Chiuso ora, apre tra ' + durata(APRE - min), false];
    const ora = g === RIPOSO ? 'Oggi chiuso' : 'Chiuso ora';
    if (festivo(1)) return [ora + '. Domani è festa: chiama per sapere se siamo aperti', false];
    if ((g + 1) % 7 !== RIPOSO) return [ora + ', apre domani alle 18:30', false];
    if (festivo(2)) return ['Chiuso ora. Domani è martedì, giorno di chiusura', false];
    return ['Chiuso ora, riapre mercoledì alle 18:30', false];
  };
  const scriviStato = () => {
    const [t, a] = stato();
    $$('[data-stato]').forEach(e => { if (e.textContent !== t) e.textContent = t; e.classList.toggle('aperto', a); });
  };
  scriviStato();
  setInterval(scriviStato, 20000);

  /* ---------- Richiesta del tavolo ---------- */
  const f = $('.tavolo');
  const voce = (sel, v, t) => sel.add(new Option(t, v));
  const { data: oggi, min } = adesso();
  const mese = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', day: 'numeric', month: 'long' });
  voce(f.giorno, '', 'Scegli');
  for (let i = 0; i < 22; i++) {
    const d = new Date(oggi.getTime() + i * 864e5), g = d.getUTCDay();
    if (g === RIPOSO || (i === 0 && min >= 22 * 60)) continue;
    const t = GIORNI[g] + ' ' + mese.format(d);
    voce(f.giorno, t, i === 0 ? 'oggi, ' + t : i === 1 ? 'domani, ' + t : t);
  }
  const eOggi = f.giorno.options[1].text.startsWith('oggi');
  const orari = () => {
    const prima = f.ora.value, da = eOggi && f.giorno.selectedIndex === 1 ? min : 0;
    f.ora.length = 0;
    voce(f.ora, '', 'Scegli');
    for (let m = APRE; m <= 22 * 60; m += 30) if (m > da) { const t = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); voce(f.ora, t, t); }
    if ([...f.ora.options].some(o => o.value === prima)) f.ora.value = prima;
  };
  orari();
  f.giorno.addEventListener('change', orari);
  voce(f.persone, '', 'Scegli');
  for (let n = 1; n <= 12; n++) voce(f.persone, n, n);
  voce(f.persone, 'più di 12', 'più di 12');
  f.hidden = false;
  f.addEventListener('submit', e => {
    e.preventDefault();
    const n = f.persone.value;
    const t = `Ciao, vorrei prenotare un tavolo per ${n} ${n === '1' ? 'persona' : 'persone'}, ${f.giorno.value} alle ${f.ora.value}. È possibile?`;
    window.open('https://wa.me/393711097033?text=' + encodeURIComponent(t), '_blank', 'noopener');
  });

  /* ---------- Sezioni da telefono ---------- */
  const d = $('.pagine');
  $('.testa__apri').addEventListener('click', () => d.showModal());
  $('.pagine__chiudi').addEventListener('click', () => d.close());
  $$('a', d).forEach(a => a.addEventListener('click', () => d.close()));
  matchMedia('(min-width: 960px)').addEventListener('change', e => e.matches && d.open && d.close());

  /* ---------- I titoli si marchiano ---------- */
  if (!calmo.matches && 'IntersectionObserver' in window) {
    const oss = new IntersectionObserver(l => l.forEach(x => {
      if (!x.isIntersecting) return;
      oss.unobserve(x.target);
      x.target.classList.replace('freddo', 'caldo');
      x.target.addEventListener('animationend', () => x.target.classList.remove('caldo'), { once: true });
    }), { rootMargin: '0px 0px -18% 0px' });
    $$('.brucia').forEach(t => {
      if (t.getBoundingClientRect().top < innerHeight) return;
      t.classList.add('freddo'); oss.observe(t);
    });
  }

  /* ---------- Il ferro marchia il panino ---------- */
  const scena = $('.scena'), prima = $('.marchio__prima'), brace = $('.marchio__brace'), ferro = $('.ferro'), tela = $('.fumo');
  const c = tela.getContext('2d');
  let corsa = 0;

  // sbuffo morbido, disegnato una volta sola
  const sbuffo = document.createElement('canvas'); sbuffo.width = sbuffo.height = 128;
  { const s = sbuffo.getContext('2d'), g = s.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,250,242,.5)'); g.addColorStop(.5, 'rgba(250,242,230,.18)'); g.addColorStop(1, 'rgba(245,235,220,0)');
    s.fillStyle = g; s.fillRect(0, 0, 128, 128); }
  // punti lungo la scritta, in frazioni della foto
  const RIGA = [[.23, .47], [.27, .42], [.32, .39], [.37, .355], [.42, .35], [.5, .33], [.56, .34], [.63, .335], [.7, .33], [.76, .35]];

  const fumo = id => {
    const lato = tela.clientWidth, k = Math.min(devicePixelRatio || 1, 1.5, 1400 / lato);
    tela.width = tela.height = Math.round(lato * k);
    const L = tela.width, nubi = [], scintille = [];
    const t0 = performance.now(); let ultimo = t0, resto = 0;
    for (let i = 0; i < 46; i++) {
      const [x, y] = RIGA[Math.random() * RIGA.length | 0], a = -Math.PI * Math.random();
      scintille.push({ x, y, vx: Math.cos(a) * (.1 + Math.random() * .4), vy: Math.sin(a) * (.15 + Math.random() * .45), v: 0, d: .35 + Math.random() * .6 });
    }
    const passo = t => {
      if (id !== corsa) return;
      const dt = Math.min((t - ultimo) / 1000, .05), eta = (t - t0) / 1000; ultimo = t;
      resto += dt * (eta < .75 ? 95 : eta < 2.6 ? 26 : 0);
      while (resto > 1) {
        resto--;
        const [x, y] = RIGA[Math.random() * RIGA.length | 0];
        nubi.push({ x: x + (Math.random() - .5) * .05, y: y + (Math.random() - .5) * .03, vx: (Math.random() - .5) * .05, vy: -.07 - Math.random() * .13, r: .02 + Math.random() * .03, v: 0, d: 1.1 + Math.random() * 1.3, f: Math.random() * 6 });
      }
      c.clearRect(0, 0, L, L);
      for (let i = nubi.length; i--;) {
        const n = nubi[i]; n.v += dt / n.d;
        if (n.v >= 1) { nubi.splice(i, 1); continue; }
        n.x += (n.vx + Math.sin(eta * 2 + n.f) * .025) * dt; n.y += n.vy * dt; n.r += .055 * dt;
        c.globalAlpha = Math.min(n.v * 6, 1) * (1 - n.v) * .8;
        c.drawImage(sbuffo, (n.x - n.r) * L, (n.y - n.r) * L, n.r * 2 * L, n.r * 2 * L);
      }
      c.globalAlpha = 1; c.lineCap = 'round';
      for (const s of scintille) {
        s.v += dt / s.d; if (s.v >= 1) continue;
        s.vy += .9 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        c.strokeStyle = `rgba(255,${200 - s.v * 130 | 0},${90 - s.v * 80 | 0},${1 - s.v})`; c.lineWidth = L * .0028;
        c.beginPath(); c.moveTo(s.x * L, s.y * L); c.lineTo((s.x - s.vx * .025) * L, (s.y - s.vy * .025) * L); c.stroke();
      }
      if (eta < 2.7 || nubi.length) requestAnimationFrame(passo); else c.clearRect(0, 0, L, L);
    };
    requestAnimationFrame(passo);
  };

  const marchia = async () => {
    const id = ++corsa;
    scena.classList.remove('fatto');
    [prima, brace, ferro].forEach(e => e.getAnimations().forEach(a => a.cancel()));
    c.clearRect(0, 0, tela.width, tela.height);
    const via = 'translateY(-175%) rotate(-5deg)', giu = 'translateY(0) rotate(0deg)';
    const tutto = 3500;
    const corsaFerro = ferro.animate([
      { transform: via, opacity: 1, easing: 'cubic-bezier(.3,.7,.3,1)' },
      { transform: 'translateY(-34%) rotate(-1.5deg)', opacity: 1, offset: .24, easing: 'cubic-bezier(.7,0,.9,.4)' },
      { transform: giu, opacity: 1, offset: .32 },
      { transform: 'translateY(.8%) rotate(.25deg)', opacity: 1, offset: .42 },
      { transform: giu, opacity: 1, offset: .56, easing: 'cubic-bezier(.5,0,.7,.4)' },
      { transform: 'translateY(-175%) rotate(4deg)', opacity: 1, offset: .82 },
      { transform: 'translateY(-175%) rotate(4deg)', opacity: 0 }
    ], tutto);
    // il contatto si conta da quando il ferro parte davvero
    await corsaFerro.ready.catch(() => {});
    setTimeout(() => {
      if (id !== corsa) return;
      fumo(id);
      prima.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
      const b = brace.animate([
        { opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .32 }, { opacity: .7, offset: .42 }, { opacity: .85, offset: .5 },
        { opacity: .45, offset: .66 }, { opacity: .5, offset: .72 }, { opacity: 0 }
      ], 4200);
      b.finished.then(() => { if (id === corsa) scena.classList.add('fatto'); }).catch(() => {});
    }, tutto * .32);
  };

  if (calmo.matches) { scena.classList.add('fatto'); $('.scena__rifai').hidden = true; }
  else {
    $('.scena__rifai').addEventListener('click', marchia);
    // parte quando le immagini sono pronte, comunque entro due secondi e mezzo
    Promise.race([
      Promise.all($$('.scena__foto img').map(i => i.decode().catch(() => {}))),
      new Promise(r => setTimeout(r, 2500))
    ]).then(() => setTimeout(marchia, 350));
  }
})();
