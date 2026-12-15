(() => {
  'use strict';

  const products = Object.freeze([
    { id: '9', label: '9 顆', price: 900 },
    { id: '10', label: '10 顆', price: 800 },
    { id: '11', label: '11 顆', price: 700 },
    { id: '6-7', label: '6–7 顆', price: 1000 }
  ].map(Object.freeze));
  const key = 'wuba.cart.v1';
  const max = 99;
  const money = value => 'NT$ ' + value.toLocaleString('en-US');
  const icon = path => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const bag = icon('<path d="M5 7h14l1.5 13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1L5 7Z"/><path d="M8.5 10V6a3.5 3.5 0 0 1 7 0v4"/>');
  const remove = icon('<path d="M3 6h18m-16 0 1 13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-13M9 6V3h6v3m-5 4v7m4-7v7"/>');
  const copy = icon('<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/>');
  const truck = icon('<path d="M5 18H2V5h13v13H9m6-10h4l3 5v5h-1m-4 0h-2m0-5h7"/><circle cx="7" cy="18" r="2"/><circle cx="19" cy="18" r="2"/>');

  function readCart() {
    const items = {};
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      for (const { id } of products) {
        const n = saved?.[id];
        if (Number.isInteger(n) && n > 0) items[id] = Math.min(n, max);
      }
    } catch { /* Storage may be unavailable when opened directly from a file. */ }
    return items;
  }

  let items = readCart();
  const drawer = document.createElement('dialog');
  drawer.id = 'wuba-cart';
  drawer.setAttribute('aria-labelledby', 'wc-title');
  drawer.innerHTML = `
    <div class="wc-head">
      <h2 id="wc-title">${bag} 購物車</h2>
      <button class="wc-icon" data-close aria-label="關閉購物車" autofocus>${icon('<path d="m6 6 12 12M6 18 18 6"/>')}</button>
    </div>
    <div class="wc-empty">
      <span>${bag}</span>
      <h3>購物車還是空的</h3>
      <p>來挑一盒台東吳爸釋迦吧！</p>
      <button class="wc-primary" data-shop>前往選購 ${icon('<path d="M4 12h16m-6-6 6 6-6 6"/>')}</button>
    </div>
    <div class="wc-tools">
      <span class="wc-shipping">${truck} 每盒售價已含宅配</span>
      <button data-clear>清空購物車</button>
    </div>
    <div class="wc-confirm" hidden>
      <strong>確定清空購物車？</strong>
      <button data-cancel>取消</button><button data-confirm>確定清空</button>
    </div>
    <ul class="wc-list" aria-label="已選商品">
      ${products.map(({ id, label, price }) => `
        <li data-id="${id}">
          <img src="assets/fruit.webp" alt="" loading="lazy" width="88" height="88">
          <div class="wc-details">
            <div class="wc-name">
              <h3>台東釋迦・${label}裝</h3>
              <button class="wc-icon" data-remove aria-label="移除 ${label}裝">${remove}</button>
            </div>
            <p>${money(price)} / 盒</p>
            <div class="wc-row">
              <div class="wc-qty">
                <button data-less aria-label="${label}裝減少一盒">${icon('<path d="M5 12h14"/>')}</button>
                <input type="number" min="1" max="${max}" inputmode="numeric" aria-label="${label}裝盒數">
                <button data-more aria-label="${label}裝增加一盒">${icon('<path d="M5 12h14M12 5v14"/>')}</button>
              </div>
              <strong></strong>
            </div>
          </div>
        </li>`).join('')}
    </ul>
    <div class="wc-foot">
      <div class="wc-total" aria-live="polite" aria-atomic="true"><span></span><strong></strong></div>
      <p>此為購物車樣板，複製摘要不會送出訂單或扣款。</p>
      <div class="wc-manual" hidden>
        <label for="wc-text">請長按或使用快捷鍵複製以下摘要</label>
        <textarea id="wc-text" rows="4" readonly></textarea>
      </div>
      <button class="wc-primary" data-copy>${copy} 複製訂單摘要</button>
      <button class="wc-continue" data-shop>繼續選購</button>
    </div>
    <div class="wc-status" role="status"></div>`;
  document.body.append(drawer);
  const find = selector => drawer.querySelector(selector);
  const rows = products.map(product => ({ ...product, row: find(`[data-id="${product.id}"]`) }));
  const list = find('.wc-list');
  const manual = find('.wc-manual');
  const empty = find('.wc-empty');
  const confirm = find('.wc-confirm');
  const tools = find('.wc-tools');
  const status = find('.wc-status');
  let timer;

  function announce(text) {
    clearTimeout(timer);
    status.textContent = text;
    timer = setTimeout(() => { status.textContent = ''; }, 3200);
  }

  function resetActions() {
    status.textContent = '';
    confirm.hidden = true;
    tools.hidden = !empty.hidden;
    manual.hidden = true;
  }

  function render() {
    let count = 0;
    let sum = 0;
    for (const { id, price, row } of rows) {
      const qty = items[id] || 0;
      row.hidden = !qty;
      if (!qty) continue;
      count += qty;
      sum += qty * price;
      row.querySelector('input').value = qty;
      row.querySelector('[data-less]').disabled = qty <= 1;
      row.querySelector('[data-more]').disabled = qty >= max;
      row.querySelector('strong').textContent = money(qty * price);
    }
    document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = count; });
    empty.hidden = !!count;
    list.hidden = find('.wc-foot').hidden = !count;
    find('.wc-total span').textContent = `總計（${count} 盒）`;
    find('.wc-total strong').textContent = money(sum);
    resetActions();
  }

  function save() {
    render();
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      announce('此瀏覽器無法儲存，購物車僅保留到關閉或重新整理頁面。');
    }
  }

  function open() {
    if (!drawer.open) {
      resetActions();
      drawer.showModal();
    }
  }

  function setQuantity(id, qty) {
    items[id] = Math.min(max, Math.max(1, Math.trunc(qty)));
    save();
    if (qty > max) announce(`每種規格最多可選 ${max} 盒`);
  }

  function add(id, qty = 1) {
    id = String(id);
    qty = Number(qty);
    const product = rows.find(p => p.id === id);
    if (!product || !Number.isInteger(qty) || qty < 1) return;
    open();
    setQuantity(id, (items[id] || 0) + qty);
    const offset = product.row.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
    if (offset > 0) list.scrollTop += offset;
    else if (product.row.getBoundingClientRect().top < list.getBoundingClientRect().top) list.scrollTop = 0;
  }

  function summary() {
    const lines = ['台東吳爸釋迦｜訂購清單'];
    let count = 0;
    let sum = 0;
    for (const { id, label, price } of products) {
      const qty = items[id];
      if (!qty) continue;
      count += qty;
      sum += qty * price;
      lines.push(`${label}裝 × ${qty} 盒  ${money(price * qty)}`);
    }
    lines.push(`共 ${count} 盒，合計 ${money(sum)}（含宅配）`);
    return lines.join('\n');
  }

  find('[data-copy]').onclick = async () => {
    const text = summary();
    try {
      await navigator.clipboard.writeText(text);
      if (!drawer.open || text !== summary()) return;
      manual.hidden = true;
      announce('已複製訂單摘要');
    } catch {
      if (!drawer.open || text !== summary()) return;
      const field = find('#wc-text');
      manual.hidden = false;
      field.value = text;
      field.focus();
      field.select();
    }
  };

  for (const { id, row } of rows) {
    const field = row.querySelector('input');
    row.querySelector('[data-less]').onclick = () => setQuantity(id, items[id] - 1);
    row.querySelector('[data-more]').onclick = () => setQuantity(id, items[id] + 1);
    field.onchange = () => setQuantity(id, Number(field.value) || items[id]);
    field.onkeydown = e => { if (e.key === 'Enter') field.blur(); };
    row.querySelector('[data-remove]').onclick = () => {
      delete items[id];
      save();
      (find('li:not([hidden]) [data-remove]') || find('.wc-empty button')).focus();
    };
  }

  find('[data-clear]').onclick = () => {
    tools.hidden = true;
    confirm.hidden = false;
    find('[data-cancel]').focus();
  };
  find('[data-cancel]').onclick = () => {
    resetActions();
    find('[data-clear]').focus();
  };
  find('[data-confirm]').onclick = () => {
    items = {};
    save();
    find('.wc-empty button').focus();
  };
  find('[data-close]').onclick = () => drawer.close();
  drawer.addEventListener('click', e => {
    if (e.target === drawer && e.clientX < drawer.getBoundingClientRect().left) drawer.close();
  });
  drawer.querySelectorAll('[data-shop]').forEach(button => {
    button.onclick = () => {
      drawer.close();
      document.getElementById('shop')?.scrollIntoView({ block: 'start' });
    };
  });
  document.querySelectorAll('[data-cart-open]').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', drawer.id);
    button.addEventListener('click', open);
  });
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) {
      items = readCart();
      render();
    }
  });

  render();
  window.WubaCart = Object.freeze({ products, add, open });
})();
