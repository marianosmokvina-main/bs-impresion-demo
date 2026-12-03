/* BS Impresión — catálogo, ficha con calculadora, combo y titulares que se imprimen. Sin dependencias. */
(() => {
  const BS = window.BS;
  const WA = '5492478559142';
  const MSJ_DEFECTO = 'Hola, quiero hacer un pedido personalizado. Te mando mi logo.';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const plata = (n) => '$' + Math.round(n).toLocaleString('es-AR');
  const wa = (texto) => `https://wa.me/${WA}?text=${encodeURIComponent(texto)}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const normal = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const medida = (s) => s.replace(/cm\s*x\s*/gi, ' × ').replace(/(\d)cm/gi, '$1 cm');
  const porId = Object.fromEntries(BS.productos.map((p) => [p.id, p]));

  const foto = (clave, sizes, alt = '', lazy = true) => {
    const [w, h] = BS.medidas[clave] || [600, 800];
    return `<img src="assets/img/${clave}-400.webp" srcset="assets/img/${clave}-400.webp 400w, assets/img/${clave}-800.webp ${w}w" sizes="${sizes}" width="${w}" height="${h}"${lazy ? ' loading="lazy" decoding="async"' : ''} alt="${esc(alt)}">`;
  };

  /* ---------- WhatsApp por defecto ---------- */
  $$('[data-wa]').forEach((a) => { a.href = wa(MSJ_DEFECTO); a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- Fotos de secciones ---------- */
  const listas = {
    tira: { sizes: '(min-width: 900px) 280px, 64vw', alt: 'Trabajo de impresión 3D personalizado' },
    combos: { sizes: '(min-width: 900px) 160px, 25vw', alt: '' },
    mates: { sizes: '(min-width: 900px) 200px, 44vw', alt: 'Mate personalizado impreso en 3D' },
    galeria: { sizes: '(min-width: 900px) 290px, (min-width: 640px) 33vw, 50vw', alt: 'Trabajo de impresión 3D personalizado' },
  };
  // La tira va enseguida; combos, mates y galería se arman cuando el navegador está libre,
  // para no frenar el arranque. La galería pinta 12 y el resto recién con "Ver más trabajos".
  const llenar = (tipo, desde = 0, hasta = Infinity) => {
    const ul = $(`[data-fotos="${tipo}"]`); const cfg = listas[tipo];
    ul.insertAdjacentHTML('beforeend', BS[tipo].slice(desde, hasta).map((k) => `<li>${foto(k, cfg.sizes, cfg.alt)}</li>`).join(''));
  };
  // Se espera a que termine la impresión del titular (~1,7 s) para no competir con ella.
  const enReposo = (fn) => setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : fn()), 2200);
  // La tira recorre todos los trabajos: primero las 10 elegidas y después el resto.
  BS.tira = [...BS.tira, ...BS.galeria.filter((k) => !BS.tira.includes(k))];
  llenar('tira', 0, 10);
  const tira = $('.tira__fila');
  const flechasTira = $$('[data-tira]');
  const estadoTira = () => {
    flechasTira[0].disabled = tira.scrollLeft < 4;
    flechasTira[1].disabled = tira.scrollLeft + tira.clientWidth > tira.scrollWidth - 4;
  };
  flechasTira.forEach((b) => b.addEventListener('click', () => tira.scrollBy({ left: +b.dataset.tira * tira.clientWidth * .8, behavior: 'smooth' })));
  tira.addEventListener('scroll', estadoTira, { passive: true });
  enReposo(() => { llenar('tira', 10); estadoTira(); llenar('combos'); llenar('mates'); llenar('galeria', 0, 12); });
  const mas = $('[data-mas]');
  if (mas) {
    if (BS.galeria.length <= 12) mas.hidden = true;
    mas.addEventListener('click', () => {
      const n = $$('.galeria li').length;
      llenar('galeria', n);
      mas.hidden = true;
      $$('.galeria li')[n]?.scrollIntoView({ block: 'nearest' });
    });
  }

  /* ---------- Combo (se guarda en el navegador) ---------- */
  let combo = [];
  try { combo = JSON.parse(localStorage.getItem('bs-combo')) || []; } catch { combo = []; }
  combo = combo.filter((i) => porId[i.id]);
  const guardar = () => { try { localStorage.setItem('bs-combo', JSON.stringify(combo)); } catch {} };
  const enCombo = (id) => combo.find((i) => i.id === id);

  /* ---------- Catálogo ---------- */
  const grilla = $('[data-grilla]');
  const filtros = $('[data-filtros]');
  const buscar = $('[data-buscar]');
  const vacio = $('[data-vacio]');
  let categoria = 'todos';
  $('[data-total]').textContent = BS.productos.length;

  filtros.innerHTML = [{ id: 'todos', nombre: 'Todos' }, ...BS.categorias]
    .map((c) => `<button class="filtro" type="button" data-cat="${c.id}" aria-pressed="${c.id === 'todos'}">${esc(c.nombre)}</button>`).join('');

  const tarjeta = (p) => {
    const desde = p.precios.length ? `Desde <b>${plata(p.desde)}</b> c/u` : `Desde <b>${plata(p.desde)}</b>`;
    const minimo = p.minimo > 1 ? `<span class="card__min">Mínimo ${p.minimo} u.</span>` : '';
    const check = `<span class="card__en-combo" title="En tu combo"${enCombo(p.id) ? '' : ' hidden'}><svg aria-hidden="true"><use href="#i-check"/></svg></span>`;
    return `<li><button class="card" type="button" data-id="${p.id}">
      <span class="card__foto">${foto(p.foto, '(min-width: 900px) 280px, (min-width: 640px) 33vw, 50vw', `${p.nombre} personalizados, impresos en 3D por BS Impresión`)}${check}</span>
      <span class="card__nombre">${esc(p.nombre)}</span>
      <span class="card__precio">${desde}</span>${minimo}
      <span class="card__ver">Ver precios</span>
    </button></li>`;
  };

  // "Todos" sin búsqueda: una fila deslizable por categoría. Con filtro o búsqueda: rejilla.
  const pintar = () => {
    const q = normal(buscar.value.trim());
    if (categoria === 'todos' && !q) {
      grilla.classList.add('is-filas');
      grilla.innerHTML = BS.categorias.map((c) => {
        const ps = BS.productos.filter((p) => p.categoria === c.id);
        return `<li class="fila"><div class="fila__cab"><h3 class="fila__titulo">${esc(c.nombre)}</h3><button class="enlace" type="button" data-ir="${c.id}">Ver los ${ps.length}</button><span class="fila__flechas"><button type="button" data-mover="-1" aria-label="Anteriores" disabled><svg aria-hidden="true" style="transform:scaleX(-1)"><use href="#i-flecha"/></svg></button><button type="button" data-mover="1" aria-label="Siguientes"><svg aria-hidden="true"><use href="#i-flecha"/></svg></button></span></div>
          <ul class="fila__lista">${ps.map(tarjeta).join('')}</ul></li>`;
      }).join('');
      vacio.hidden = true;
      $$('.fila__lista', grilla).forEach((l) => l.addEventListener('scroll', () => flechas(l), { passive: true }));
      return;
    }
    grilla.classList.remove('is-filas');
    const lista = BS.productos.filter((p) =>
      (categoria === 'todos' || p.categoria === categoria) &&
      (!q || normal(`${p.nombre} ${p.buscar} ${p.descripcion}`).includes(q)));
    grilla.innerHTML = lista.map(tarjeta).join('');
    vacio.hidden = lista.length > 0;
    if (!lista.length) $('[data-vacio-q]').textContent = buscar.value.trim() || $(`[data-cat="${categoria}"]`).textContent;
  };
  const flechas = (l) => {
    const f = l.parentElement.querySelectorAll('[data-mover]');
    f[0].disabled = l.scrollLeft < 4;
    f[1].disabled = l.scrollLeft + l.clientWidth > l.scrollWidth - 4;
  };
  const marcarCombo = () => $$('.card', grilla).forEach((c) => { const b = $('.card__en-combo', c); if (b) b.hidden = !enCombo(c.dataset.id); });
  const elegirCategoria = (id) => {
    categoria = id;
    $$('.filtro', filtros).forEach((f) => f.setAttribute('aria-pressed', f.dataset.cat === id));
    pintar();
  };
  filtros.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    elegirCategoria(b.dataset.cat);
  });
  grilla.addEventListener('click', (e) => {
    const m = e.target.closest('[data-mover]');
    if (m) { const l = m.closest('.fila').querySelector('.fila__lista'); l.scrollBy({ left: +m.dataset.mover * l.clientWidth * .8, behavior: 'smooth' }); return; }
    const ir = e.target.closest('[data-ir]'); if (!ir) return;
    elegirCategoria(ir.dataset.ir);
    $(`[data-cat="${ir.dataset.ir}"]`).scrollIntoView({ block: 'nearest', inline: 'center' });
    $('#catalogo-titulo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  buscar.addEventListener('input', () => {
    if (buscar.value && categoria !== 'todos') { categoria = 'todos'; $$('.filtro', filtros).forEach((f) => f.setAttribute('aria-pressed', f.dataset.cat === 'todos')); }
    pintar();
  });
  grilla.addEventListener('click', (e) => { const c = e.target.closest('[data-id]'); if (c) abrirFicha(c.dataset.id, c); });
  pintar();

  /* ---------- Hojas (dialog) ---------- */
  let volverA = null;
  const abrirHoja = (d, origen) => {
    volverA = origen || document.activeElement;
    document.documentElement.classList.add('is-modal');
    d.showModal();
  };
  $$('dialog.hoja').forEach((d) => {
    d.addEventListener('close', () => {
      document.documentElement.classList.remove('is-modal');
      volverA?.focus?.({ preventScroll: true });
    });
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  });

  /* ---------- Ficha con calculadora ---------- */
  const ficha = $('[data-ficha]');
  const f = {
    foto: $('[data-ficha-foto]'), nombre: $('[data-ficha-nombre]'), desc: $('[data-ficha-desc]'), det: $('[data-ficha-detalles]'),
    lbl: $('[data-ficha-lbl]'), chips: $('[data-ficha-chips]'), total: $('[data-ficha-total]'), u: $('[data-ficha-u]'),
    ahorro: $('[data-ficha-ahorro]'), wa: $('[data-ficha-wa]'), combo: $('[data-ficha-combo]'),
  };
  let actual = null; let sel = 0;

  const opciones = (p) => p.precios.length
    ? p.precios.map(([q, t]) => ({ etiqueta: `${q} u`, q, v: null, total: t, unidad: t / q }))
    : p.variantes.map(([v, t]) => ({ etiqueta: medida(v), q: 1, v: medida(v), total: t, unidad: null }));

  const pintarFicha = () => {
    const p = actual; const ops = opciones(p); const o = ops[sel];
    $$('.chip', f.chips).forEach((c, i) => c.setAttribute('aria-checked', i === sel));
    f.total.textContent = plata(o.total);
    f.u.innerHTML = o.unidad ? `<b>${plata(o.unidad)}</b>por unidad` : '';
    const base = ops[0];
    f.ahorro.textContent = o.unidad && sel > 0 && o.unidad < base.unidad
      ? `Pagás ${plata(base.unidad - o.unidad)} menos por unidad que pidiendo ${base.q}.` : '';
    const texto = o.v
      ? `Hola, quiero pedir ${p.nombre}, ${o.v} (${plata(o.total)} según el catálogo). Te mando mi logo.`
      : `Hola, quiero pedir ${o.q} u. de ${p.nombre} (${plata(o.total)} según el catálogo). Te mando mi logo.`;
    f.wa.href = wa(texto);
    const ya = enCombo(p.id);
    const igual = ya && ya.q === o.q && ya.v === o.v;
    f.combo.setAttribute('aria-pressed', !!igual);
    f.combo.innerHTML = igual ? 'En tu combo <svg aria-hidden="true"><use href="#i-check"/></svg>' : 'Sumar al combo';
  };

  const abrirFicha = (id, origen) => {
    const p = porId[id]; if (!p) return;
    actual = p;
    const ya = enCombo(id);
    const ops = opciones(p);
    sel = ya ? Math.max(0, ops.findIndex((o) => o.q === ya.q && o.v === ya.v)) : 0;
    const [w, h] = BS.medidas[p.foto] || [600, 800];
    f.foto.src = `assets/img/${p.foto}-800.webp`; f.foto.width = w; f.foto.height = h;
    f.foto.alt = `${p.nombre} personalizados, impresos en 3D por BS Impresión`;
    f.nombre.textContent = p.nombre;
    f.desc.textContent = p.descripcion;
    f.det.innerHTML = p.detalles.map((d) => `<li>${esc(d)}</li>`).join('');
    f.lbl.textContent = p.precios.length ? 'Elegí la cantidad' : 'Elegí la medida';
    f.chips.innerHTML = ops.map((o, i) => `<button class="chip" type="button" role="radio" aria-checked="${i === sel}" data-i="${i}">${esc(o.etiqueta)}</button>`).join('');
    pintarFicha();
    abrirHoja(ficha, origen);
    ficha.scrollTop = 0;
    $('.ficha__cuerpo').scrollTop = 0;
  };
  f.chips.addEventListener('click', (e) => { const c = e.target.closest('[data-i]'); if (!c) return; sel = +c.dataset.i; pintarFicha(); });
  f.chips.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const n = $$('.chip', f.chips).length; sel = (sel + (e.key === 'ArrowRight' ? 1 : n - 1)) % n; pintarFicha();
    $$('.chip', f.chips)[sel].focus(); e.preventDefault();
  });
  f.combo.addEventListener('click', () => {
    const o = opciones(actual)[sel];
    const item = { id: actual.id, q: o.q, v: o.v, t: o.total };
    const i = combo.findIndex((x) => x.id === actual.id);
    if (i >= 0) combo[i] = item; else combo.push(item);
    guardar(); pintarFicha(); pintarCombo(true); marcarCombo();
  });
  $$('[data-abrir]').forEach((b) => b.addEventListener('click', () => abrirFicha(b.dataset.abrir, b)));

  /* ---------- Panel del combo ---------- */
  const pildora = $('[data-combo-abrir]');
  const panel = $('[data-panel]');
  const pl = { vacio: $('[data-panel-vacio]'), lista: $('[data-panel-lista]'), suma: $('[data-panel-suma]'), total: $('[data-panel-total]'), wa: $('[data-panel-wa]') };
  const pintarCombo = (salto = false) => {
    const n = combo.length;
    pildora.hidden = n === 0;
    $('[data-combo-n]').textContent = n;
    $('[data-combo-palabra]').textContent = n === 1 ? 'producto' : 'productos';
    if (salto) { pildora.classList.remove('is-salto'); void pildora.offsetWidth; pildora.classList.add('is-salto'); }
    pl.vacio.hidden = n > 0; pl.suma.hidden = n === 0;
    pl.lista.innerHTML = combo.map((i) => {
      const p = porId[i.id];
      return `<li><span class="n">${esc(p.nombre)}</span><span class="p">${plata(i.t)}</span><span class="q">${i.v ? esc(i.v) : `${i.q} u.`}</span><button type="button" data-quitar="${i.id}">Quitar</button></li>`;
    }).join('');
    const suma = combo.reduce((s, i) => s + i.t, 0);
    pl.total.textContent = plata(suma);
    const lineas = combo.map((i) => `– ${i.v ? `${porId[i.id].nombre}, ${i.v}` : `${i.q} u. ${porId[i.id].nombre}`}`).join('\n');
    pl.wa.href = wa(`Hola, quiero cotizar este combo:\n${lineas}\nSuma de referencia: ${plata(suma)}. Te mando mi logo.`);
  };
  pildora.addEventListener('click', () => abrirHoja(panel, pildora));
  pl.lista.addEventListener('click', (e) => {
    const b = e.target.closest('[data-quitar]'); if (!b) return;
    combo = combo.filter((i) => i.id !== b.dataset.quitar); guardar(); pintarCombo(); marcarCombo();
    if (!combo.length) $('[data-panel-vaciar]').blur();
  });
  $('[data-panel-vaciar]').addEventListener('click', () => { combo = []; guardar(); pintarCombo(); marcarCombo(); });
  pintarCombo();

  /* ---------- Barra de filtros pegada ---------- */
  const barra = $('.barra');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => barra.classList.toggle('is-pegada', e.intersectionRatio < 1 && e.boundingClientRect.top < 1), { threshold: [1] }).observe(barra);
  }

  /* ---------- Titular del inicio: se imprime cuando la fuente está lista y el armado pesado ya pasó ---------- */
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imprimir = (el) => {
    el.classList.add('is-printing'); console.timeStamp?.('impresion'); window.__impIni = performance.now();
    // al terminar se sueltan las capas preparadas
    el.querySelector('.print__cabezal').addEventListener('animationend', (e) => { if (e.animationName === 'imp-salir') el.classList.add('is-done'); });
  };
  const hero = $('[data-print-auto]');
  if (hero) {
    if (quieto) hero.classList.add('is-printing');
    else {
      // espera la fuente y las 3 fotos del inicio ya decodificadas (máximo 1,5 s)
      const fuente = document.fonts ? document.fonts.load('800 1em Archivo') : Promise.resolve();
      const fotos = $$('.collage img').map((i) => (i.decode ? i.decode().catch(() => {}) : null));
      Promise.race([Promise.all([fuente, ...fotos]), new Promise((r) => setTimeout(r, 1500))])
        .then(() => requestAnimationFrame(() => requestAnimationFrame(() => imprimir(hero))));
    }
  }

  /* ---------- Titular del cierre: se imprime al llegar ---------- */
  const cierre = $('.print--io');
  if (cierre) {
    if (quieto || !('IntersectionObserver' in window)) cierre.classList.add('is-printing');
    else {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { imprimir(cierre); io.disconnect(); } }, { threshold: .6 });
      io.observe(cierre);
    }
  }

  /* ---------- Botón flotante: aparece recién cuando el botón del inicio sale de la pantalla,
     y se esconde en el cierre (que ya tiene su propio botón) ---------- */
  const flota = $('.wa-flota');
  const zonas = { inicio: $('.hero__acciones'), cierre: $('.cierre') };
  const visible = { inicio: true, cierre: false };
  const actualizarFlota = () => flota.classList.toggle('is-oculto', visible.inicio || visible.cierre);
  if (flota) actualizarFlota();
  if ('IntersectionObserver' in window && flota) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { visible[e.target === zonas.inicio ? 'inicio' : 'cierre'] = e.isIntersecting; });
      actualizarFlota();
    }, { threshold: [0, .25] });
    Object.values(zonas).forEach((z) => z && io.observe(z));
  } else if (flota) { visible.inicio = false; actualizarFlota(); }
})();
