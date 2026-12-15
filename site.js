(() => {
  'use strict';
  const get = selector => document.querySelector(selector);
  const price = n => 'NT$ ' + n.toLocaleString('en-US');

  // The edge of the delivery stamp is a single scalloped path.
  const points = Array.from({ length: 384 }, (_, i) => {
    const a = i * 2 * Math.PI / 384;
    const r = 64.5 + 1.65 * Math.cos(24 * a);
    return [(68 + r * Math.cos(a)).toFixed(2), (68 + r * Math.sin(a)).toFixed(2)].join(',');
  });
  get('#edge').setAttribute('d', 'M' + points.join('L') + 'Z');

  const nav = get('#navigation');
  const menu = get('#menu');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => get(link.hash));
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
  });
  matchMedia('(min-width:941px)').addEventListener('change', () => toggleMenu(false));

  let active = -1;
  function updateNav() {
    let current = 0;
    const y = Math.max(110, innerHeight * .28);
    sections.forEach((section, i) => { if (section.getBoundingClientRect().top < y) current = i; });
    if (Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) current = sections.length - 1;
    if (active === current) return;
    links[active]?.removeAttribute('aria-current');
    links[current].setAttribute('aria-current', 'location');
    active = current;
  }
  window.addEventListener('scroll', updateNav, {passive:true});
  window.addEventListener('resize', updateNav);
  updateNav();

  const poster = get('#poster');
  document.querySelectorAll('[data-poster]').forEach(button => {
    button.addEventListener('click', () => poster.showModal());
  });
  get('#poster button').addEventListener('click', () => poster.close());
  poster.addEventListener('click', e => {
    if (e.target !== poster) return;
    const rect = poster.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) poster.close();
  });

  const { products, add } = window.WubaCart;
  const form = get('#order');
  const field = get('#boxes');
  const less = get('#less');
  const more = get('#more');
  const subtotal = get('#subtotal');
  const readQty = () => Math.min(99, Math.max(1, Math.trunc(field.valueAsNumber) || 1));
  const choice = () => products.find(item => item.id === form.elements.sizeOption.value);
  for (const [index, item] of products.entries()) {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.value = item.id;
    radio.name = 'sizeOption';
    radio.checked = radio.defaultChecked = index === 0;
    const span = document.createElement('span');
    const cost = document.createElement('small');
    cost.textContent = price(item.price);
    span.append(item.label + ' ', cost);
    label.append(radio, span);
    get('#options').append(label);
  }
  function recalculate() {
    less.disabled = readQty() === 1;
    more.disabled = readQty() === 99;
    subtotal.value = price(choice().price * readQty());
  }
  function setQty(qty) {
    field.value = Math.min(99, Math.max(1, qty));
    recalculate();
  }
  less.addEventListener('click', () => setQty(readQty() - 1));
  more.addEventListener('click', () => setQty(readQty() + 1));
  field.addEventListener('change', () => setQty(readQty()));
  form.addEventListener('input', recalculate);
  form.addEventListener('submit', e => {
    e.preventDefault();
    add(choice().id, readQty());
    setQty(1);
  });
  recalculate();
  window.addEventListener('pageshow', recalculate);
})();
