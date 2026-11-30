/* ============================================================
   js/favorites.js — избранное (КР №4, самостоятельная доработка)
   • состояние — массив id товаров;
   • сохранение в localStorage (ключ STORAGE_KEYS.favorites);
   • синхронизация всех кнопок-«сердец» на странице (aria-pressed,
     класс is-active, доступное имя) и счётчика в шапке.
   =============================================================== */

const Favorites = {
  ids: [],

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.favorites);
      const parsed = raw ? JSON.parse(raw) : [];

      if (Array.isArray(parsed)) {
        this.ids = parsed
          .map((id) => Number(id))
          .filter((id) => products.some((product) => product.id === id));
      }
    } catch (error) {
      this.ids = [];
    }
  },

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(this.ids));
    } catch (error) {
      // хранилище недоступно — избранное живёт до перезагрузки
    }
  },

  init() {
    this.load();
    this.syncAll();
  },

  has(id) {
    return this.ids.includes(Number(id));
  },

  toggle(id) {
    const productId = Number(id);

    if (!products.some((product) => product.id === productId)) {
      return false;
    }

    if (this.has(productId)) {
      this.ids = this.ids.filter((item) => item !== productId);
    } else {
      this.ids.push(productId);
    }

    this.save();
    this.syncAll();
    return this.has(productId);
  },

  /** Подпись для кнопки в зависимости от состояния. */
  label(product, isActive) {
    return isActive
      ? `Убрать из избранного: ${product.title}`
      : `Добавить в избранное: ${product.title}`;
  },

  /** Обновляет одну кнопку-сердце. */
  syncButton(button) {
    const product = products.find((item) => item.id === Number(button.dataset.id));

    if (!product) {
      return;
    }

    const isActive = this.has(product.id);
    button.setAttribute('aria-pressed', String(isActive));
    button.setAttribute('aria-label', this.label(product, isActive));
    button.classList.toggle('is-active', isActive);
  },

  /** Обновляет все кнопки на странице и счётчик в шапке. */
  syncAll() {
    document
      .querySelectorAll('[data-action="toggle-favorite"]')
      .forEach((button) => this.syncButton(button));

    document.querySelectorAll('[data-favorites-count]').forEach((element) => {
      element.textContent = String(this.ids.length);
      element.hidden = this.ids.length === 0;
    });

    document.querySelectorAll('.favorites-link').forEach((link) => {
      link.setAttribute(
        'aria-label',
        `Избранное, товаров: ${this.ids.length} ${plural(this.ids.length, ['товар', 'товара', 'товаров'])}`,
      );
    });

    // Если в каталоге включён фильтр «только избранное» — перерисовать выдачу
    if (typeof Catalog !== 'undefined') {
      Catalog.refreshIfFavoritesOnly();
    }
  },
};
