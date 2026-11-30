/* ============================================================
   js/cart.js — корзина (КР №4, самостоятельная доработка)
   • состояние: items = [{ id, quantity }], промокод;
   • сохранение в localStorage (ключ STORAGE_KEYS.cart);
   • добавление / удаление / изменение количества;
   • расчёты через reduce: количество, сумма, скидка, итого;
   • отрисовка страницы корзины (cart.html) и блока «Состав заказа»
     на странице заказа (order.html).
   Все данные из localStorage проходят проверку (id существует,
   количество — положительное число), вывод — только textContent.
   =============================================================== */

const Cart = {
  items: [],
  promo: null,
  delivery: 'pickup',
  maxQuantity: 99,

  /* ---------- Хранение ---------- */
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.cart);
      if (!raw) {
        return;
      }

      const data = JSON.parse(raw);

      if (Array.isArray(data.items)) {
        this.items = data.items
          .filter(
            (item) =>
              item &&
              products.some((product) => product.id === Number(item.id)) &&
              Number.isFinite(Number(item.quantity)) &&
              Number(item.quantity) > 0,
          )
          .map((item) => ({
            id: Number(item.id),
            quantity: Math.min(Math.floor(Number(item.quantity)), this.maxQuantity),
          }));
      }

      if (data.promo && PROMO_CODES[data.promo]) {
        this.promo = { code: data.promo, ...PROMO_CODES[data.promo] };
      }
    } catch (error) {
      // Повреждённые данные или недоступный localStorage — начинаем с пустой корзины
      this.items = [];
      this.promo = null;
    }
  },

  save() {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.cart,
        JSON.stringify({ items: this.items, promo: this.promo ? this.promo.code : null }),
      );
    } catch (error) {
      // Хранилище недоступно (приватный режим) — корзина живёт до перезагрузки
    }
  },

  init() {
    this.load();
    this.updateBadges();
  },

  /* ---------- Операции ---------- */
  find(id) {
    return this.items.find((item) => item.id === Number(id));
  },

  add(id, quantity = 1) {
    const productId = Number(id);
    const product = products.find((item) => item.id === productId);

    if (!product || !product.isAvailable) {
      return false;
    }

    const existing = this.find(productId);

    if (existing) {
      existing.quantity = Math.min(existing.quantity + quantity, this.maxQuantity);
    } else {
      this.items.push({ id: productId, quantity: Math.min(quantity, this.maxQuantity) });
    }

    this.save();
    this.updateBadges();
    return true;
  },

  remove(id) {
    this.items = this.items.filter((item) => item.id !== Number(id));
    this.save();
    this.updateBadges();
  },

  setQuantity(id, quantity) {
    const existing = this.find(id);
    const next = Math.floor(Number(quantity));

    if (!existing) {
      return;
    }

    if (!Number.isFinite(next) || next <= 0) {
      this.remove(id);
      return;
    }

    existing.quantity = Math.min(next, this.maxQuantity);
    this.save();
    this.updateBadges();
  },

  clear() {
    this.items = [];
    this.promo = null;
    this.save();
    this.updateBadges();
  },

  /* ---------- Расчёты (reduce) ---------- */

  /** Позиции корзины вместе с данными товара. */
  detailed() {
    return this.items
      .map((item) => ({
        ...item,
        product: products.find((product) => product.id === item.id),
      }))
      .filter((entry) => entry.product);
  },

  /** Общее количество единиц товара. */
  count() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  },

  /** Сумма товаров без скидки и доставки. */
  subtotal() {
    return this.detailed().reduce(
      (sum, entry) => sum + entry.product.price * entry.quantity,
      0,
    );
  },

  /** Скидка по промокоду (процент или фиксированная, но не больше суммы). */
  discount() {
    if (!this.promo) {
      return 0;
    }

    const subtotal = this.subtotal();

    return this.promo.type === 'percent'
      ? Math.round((subtotal * this.promo.value) / 100)
      : Math.min(this.promo.value, subtotal);
  },

  deliveryPrice() {
    return DELIVERY_METHODS[this.delivery]?.price || 0;
  },

  /** Итог: сумма − скидка + доставка. */
  total() {
    return Math.max(0, this.subtotal() - this.discount()) + this.deliveryPrice();
  },

  applyPromo(code) {
    const normalized = String(code || '').trim().toUpperCase();

    if (!PROMO_CODES[normalized]) {
      return false;
    }

    this.promo = { code: normalized, ...PROMO_CODES[normalized] };
    this.save();
    return true;
  },

  removePromo() {
    this.promo = null;
    this.save();
  },

  /* ---------- Счётчик в шапке ---------- */
  updateBadges() {
    const count = this.count();

    document.querySelectorAll('[data-cart-count]').forEach((element) => {
      element.textContent = String(count);
      element.hidden = count === 0;
    });

    document.querySelectorAll('.cart-link').forEach((link) => {
      link.setAttribute(
        'aria-label',
        `Корзина, товаров: ${count} ${plural(count, ['товар', 'товара', 'товаров'])}`,
      );
    });
  },

  /* ---------- Страница корзины (cart.html) ---------- */
  initCartPage() {
    const root = document.getElementById('cart-root');
    if (!root) {
      return;
    }

    this.root = root;
    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-cart-action]');
      if (!button) {
        return;
      }

      const id = Number(button.dataset.id);
      const action = button.dataset.cartAction;

      if (action === 'increase') {
        this.add(id);
      } else if (action === 'decrease') {
        this.setQuantity(id, (this.find(id)?.quantity || 1) - 1);
      } else if (action === 'remove') {
        this.remove(id);
      } else if (action === 'clear') {
        this.clear();
      } else if (action === 'remove-promo') {
        this.removePromo();
      }

      this.renderPage();
    });

    root.addEventListener('change', (event) => {
      const input = event.target.closest('[data-cart-quantity]');
      if (!input) {
        return;
      }

      this.setQuantity(input.dataset.id, input.value);
      this.renderPage();
    });

    // submit всплывает — вешаем один делегированный обработчик на корень,
    // потому что форма промокода пересоздаётся при каждой перерисовке
    root.addEventListener('submit', (event) => {
      const form = event.target.closest('#promo-form');
      if (!form) {
        return;
      }

      event.preventDefault();
      const input = form.querySelector('#promo-code');
      const applied = this.applyPromo(input?.value || '');

      this.promoFeedback = applied
        ? null
        : { text: 'Такого промокода нет. Проверьте код: STUDENT10 или FRONT500.', isError: true };

      this.renderPage();
      document.getElementById('promo-message')?.focus();
    });

    this.renderPage();
  },

  renderPage() {
    const root = this.root;
    if (!root) {
      return;
    }

    const entries = this.detailed();
    root.replaceChildren();

    if (entries.length === 0) {
      root.append(this.createEmptyState());
      this.updateSummaryText(0);
      return;
    }

    const layout = document.createElement('div');
    layout.className = 'cart-layout';
    layout.append(this.createItemsList(entries), this.createSummary({ withCheckout: true }));
    root.append(layout);
    this.updateSummaryText(this.count());
  },

  updateSummaryText(count) {
    const text = document.getElementById('cart-summary-text');
    if (!text) {
      return;
    }

    text.textContent =
      count === 0
        ? 'В корзине пока нет товаров.'
        : `В корзине ${count} ${plural(count, ['товар', 'товара', 'товаров'])} на сумму ${formatPrice(this.total())}`;
  },

  createEmptyState() {
    const block = document.createElement('div');
    block.className = 'empty-state';

    const icon = createIcon(ICONS.cart, true);
    icon.classList.add('empty-state__icon');
    const title = document.createElement('h2');
    title.className = 'empty-state__title';
    title.textContent = 'Корзина пуста';
    const text = document.createElement('p');
    text.className = 'empty-state__text';
    text.textContent = 'Добавьте товары из каталога — они появятся здесь и сохранятся даже после перезагрузки страницы.';
    const link = document.createElement('a');
    link.className = 'button button--primary';
    link.href = 'catalog.html';
    link.textContent = 'Перейти в каталог';

    block.append(icon, title, text, link);
    return block;
  },

  createItemsList(entries) {
    const list = document.createElement('ul');
    list.className = 'cart-list';

    entries.forEach((entry) => {
      const { product, quantity } = entry;
      const item = document.createElement('li');
      item.className = 'cart-item';

      const imageLink = document.createElement('a');
      imageLink.className = 'cart-item__image-link';
      imageLink.href = `product.html?id=${product.id}`;
      imageLink.setAttribute('aria-label', `${product.title}: открыть страницу товара`);
      imageLink.append(
        createProductPicture(product, {
          sizes: '96px',
          className: 'cart-item__image',
          eager: true,
        }),
      );

      const info = document.createElement('div');
      info.className = 'cart-item__info';
      const title = document.createElement('h3');
      title.className = 'cart-item__title';
      const titleLink = document.createElement('a');
      titleLink.href = `product.html?id=${product.id}`;
      titleLink.textContent = product.title;
      title.append(titleLink);
      const unitPrice = document.createElement('p');
      unitPrice.className = 'cart-item__unit-price';
      unitPrice.textContent = `${formatPrice(product.price)} за шт.`;
      info.append(title, unitPrice);

      const controls = document.createElement('div');
      controls.className = 'cart-item__controls';

      const stepper = document.createElement('div');
      stepper.className = 'qty-stepper';
      const decrease = createIconButton('qty-stepper__button', `Уменьшить количество: ${product.title}`, ICONS.minus, {
        cartAction: 'decrease',
        id: product.id,
      }, true);
      const input = document.createElement('input');
      input.className = 'qty-stepper__input';
      input.type = 'number';
      input.min = '1';
      input.max = String(this.maxQuantity);
      input.value = String(quantity);
      input.inputMode = 'numeric';
      input.dataset.cartQuantity = product.id;
      input.setAttribute('aria-label', `Количество: ${product.title}`);
      const increase = createIconButton('qty-stepper__button', `Увеличить количество: ${product.title}`, ICONS.plus, {
        cartAction: 'increase',
        id: product.id,
      }, true);
      stepper.append(decrease, input, increase);

      const sum = document.createElement('p');
      sum.className = 'cart-item__sum';
      sum.textContent = formatPrice(product.price * quantity);

      const remove = createIconButton('icon-button cart-item__remove', `Удалить из корзины: ${product.title}`, ICONS.trash, {
        cartAction: 'remove',
        id: product.id,
      }, true);

      controls.append(stepper, sum, remove);
      item.append(imageLink, info, controls);
      list.append(item);
    });

    return list;
  },

  /**
   * Блок «Ваш заказ»: суммы и промокод.
   * @param {{ withCheckout: boolean }} options — с кнопкой «Оформить заказ» (корзина)
   */
  createSummary({ withCheckout = false } = {}) {
    const summary = document.createElement('section');
    summary.className = 'cart-summary';
    summary.setAttribute('aria-labelledby', 'cart-summary-title');

    const title = document.createElement('h2');
    title.className = 'cart-summary__title';
    title.id = 'cart-summary-title';
    title.textContent = 'Ваш заказ';
    summary.append(title);

    const rows = document.createElement('dl');
    rows.className = 'cart-summary__rows';
    const count = this.count();
    const subtotal = this.subtotal();
    const discount = this.discount();

    rows.append(this.createSummaryRow(`Товары (${count})`, formatPrice(subtotal)));

    if (this.promo && discount > 0) {
      const discountRow = this.createSummaryRow(
        `Скидка по промокоду ${this.promo.code}`,
        `−${formatPrice(discount)}`,
        'cart-summary__row--discount',
      );
      rows.append(discountRow);
    }

    if (withCheckout) {
      rows.append(
        this.createSummaryRow('Доставка', 'рассчитается при оформлении', 'cart-summary__row--muted'),
      );
    } else {
      rows.append(
        this.createSummaryRow(
          `Доставка: ${DELIVERY_METHODS[this.delivery]?.label || ''}`,
          this.deliveryPrice() === 0 ? 'бесплатно' : formatPrice(this.deliveryPrice()),
        ),
      );
    }

    rows.append(
      this.createSummaryRow('Итого', formatPrice(this.total()), 'cart-summary__row--total'),
    );
    summary.append(rows);

    // Промокод
    const promoForm = document.createElement('form');
    promoForm.className = 'promo-form';
    promoForm.id = 'promo-form';
    promoForm.noValidate = true;

    const promoLabel = document.createElement('label');
    promoLabel.className = 'order-form__label';
    promoLabel.setAttribute('for', 'promo-code');
    promoLabel.textContent = this.promo ? 'Промокод применён' : 'Промокод';
    const promoInput = document.createElement('input');
    promoInput.className = 'order-form__input';
    promoInput.id = 'promo-code';
    promoInput.type = 'text';
    promoInput.placeholder = 'STUDENT10';
    promoInput.autocomplete = 'off';
    promoInput.setAttribute('aria-describedby', 'promo-message');
    promoInput.disabled = Boolean(this.promo);

    const promoButton = document.createElement('button');
    if (this.promo) {
      promoButton.type = 'button';
      promoButton.className = 'button button--secondary';
      promoButton.dataset.cartAction = 'remove-promo';
      promoButton.textContent = 'Убрать';
    } else {
      promoButton.type = 'submit';
      promoButton.className = 'button button--secondary';
      promoButton.textContent = 'Применить';
    }

    const promoRow = document.createElement('div');
    promoRow.className = 'promo-form__row';
    promoRow.append(promoInput, promoButton);

    const promoMessage = document.createElement('p');
    promoMessage.className = 'promo-message';
    promoMessage.id = 'promo-message';
    promoMessage.setAttribute('role', 'status');
    promoMessage.tabIndex = -1;

    if (this.promoFeedback) {
      promoMessage.textContent = this.promoFeedback.text;
      promoMessage.classList.add('promo-message--error');
      this.promoFeedback = null;
    } else {
      promoMessage.textContent = this.promo
        ? `Промокод ${this.promo.code} применён: ${this.promo.label}.`
        : 'Учебные промокоды: STUDENT10 (−10%) и FRONT500 (−500 руб.).';
    }

    promoForm.append(promoLabel, promoRow, promoMessage);
    summary.append(promoForm);

    if (withCheckout) {
      const actions = document.createElement('div');
      actions.className = 'cart-summary__actions';
      const checkout = document.createElement('a');
      checkout.className = 'button button--primary';
      checkout.href = 'order.html';
      checkout.textContent = 'Оформить заказ';
      const clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'button button--secondary';
      clear.dataset.cartAction = 'clear';
      clear.textContent = 'Очистить корзину';
      actions.append(checkout, clear);
      summary.append(actions);
    }

    return summary;
  },

  createSummaryRow(label, value, modifier = '') {
    const row = document.createElement('div');
    row.className = ['cart-summary__row', modifier].filter(Boolean).join(' ');
    const term = document.createElement('dt');
    term.textContent = label;
    const description = document.createElement('dd');
    description.textContent = value;
    row.append(term, description);
    return row;
  },

  /* ---------- «Состав заказа» на странице заказа (order.html) ---------- */
  initOrderSummary() {
    const summaryRoot = document.getElementById('order-summary');
    if (!summaryRoot) {
      return;
    }

    this.summaryRoot = summaryRoot;
    const form = document.getElementById('order-form');

    // Способ получения меняет доставку и итог
    form?.addEventListener('change', (event) => {
      const radio = event.target.closest('input[name="delivery"]');

      if (radio && radio.checked) {
        this.delivery = radio.value;
        this.renderOrderSummary();
      }
    });

    this.renderOrderSummary();
  },

  renderOrderSummary() {
    const root = this.summaryRoot;
    if (!root) {
      return;
    }

    const entries = this.detailed();
    root.replaceChildren();

    const productField = document.getElementById('order-product-field');
    const productSelect = document.getElementById('order-product');
    const deliveryFieldset = document.getElementById('order-delivery-fieldset');

    // Корзина пуста: предлагаем выбрать один товар вручную.
    // Пока поле скрыто, оно не участвует в проверке формы.
    if (productField) {
      productField.hidden = entries.length > 0;
    }

    if (productSelect) {
      const manual = entries.length === 0;
      productSelect.disabled = !manual;
      productSelect.required = manual;

      if (manual) {
        productSelect.setAttribute('data-validate', 'select');
      } else {
        productSelect.removeAttribute('data-validate');
        productSelect.removeAttribute('aria-invalid');
        Validation.clearFieldError(productSelect);
      }
    }

    if (deliveryFieldset) {
      deliveryFieldset.hidden = entries.length === 0;
    }

    if (entries.length === 0) {
      root.hidden = true;
      return;
    }

    root.hidden = false;

    const title = document.createElement('h2');
    title.className = 'cart-summary__title';
    title.textContent = 'Состав заказа';
    root.append(title);

    const list = document.createElement('ul');
    list.className = 'order-summary__list';
    entries.forEach((entry) => {
      const item = document.createElement('li');
      item.className = 'order-summary__item';
      item.textContent = `${entry.product.title} × ${entry.quantity} — ${formatPrice(entry.product.price * entry.quantity)}`;
      list.append(item);
    });
    root.append(list);

    const rows = document.createElement('dl');
    rows.className = 'cart-summary__rows';
    rows.append(this.createSummaryRow(`Товары (${this.count()})`, formatPrice(this.subtotal())));

    if (this.promo && this.discount() > 0) {
      rows.append(
        this.createSummaryRow(
          `Скидка по промокоду ${this.promo.code}`,
          `−${formatPrice(this.discount())}`,
          'cart-summary__row--discount',
        ),
      );
    }

    rows.append(
      this.createSummaryRow(
        `Доставка: ${DELIVERY_METHODS[this.delivery]?.label || ''}`,
        this.deliveryPrice() === 0 ? 'бесплатно' : formatPrice(this.deliveryPrice()),
      ),
      this.createSummaryRow('Итого', formatPrice(this.total()), 'cart-summary__row--total'),
    );
    root.append(rows);
  },
};
