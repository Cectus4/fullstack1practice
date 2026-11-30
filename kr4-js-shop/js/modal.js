/* ============================================================
   js/modal.js — модальное окно быстрого просмотра товара и
   всплывающие уведомления (toast)
   • используется нативный <dialog>: ловушка фокуса, закрытие по Esc
     и блокировка фона предоставляются браузером;
   • содержимое окна строится через createElement/textContent;
   • после закрытия фокус возвращается на кнопку, которая открыла окно;
   • showToast() — уведомления без alert().
   =============================================================== */

const Modal = {
  dialog: null,
  content: null,
  trigger: null,

  init() {
    this.dialog = document.getElementById('quick-view');
    this.content = document.getElementById('quick-view-content');

    if (!this.dialog || !this.content) {
      return;
    }

    this.dialog.addEventListener('click', (event) => {
      const target = event.target;

      // Кнопка «Закрыть» внутри окна
      if (target.closest('[data-modal-close]')) {
        this.close();
        return;
      }

      // Клик по backdrop (за пределами содержимого окна)
      if (target === this.dialog) {
        const rect = this.dialog.getBoundingClientRect();
        const isInside =
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom;

        if (!isInside) {
          this.close();
        }
      }
    });

    this.dialog.addEventListener('close', () => {
      if (this.trigger && typeof this.trigger.focus === 'function') {
        this.trigger.focus();
      }

      this.trigger = null;
      this.content.replaceChildren();
    });
  },

  open(product, trigger) {
    if (!this.dialog || !product) {
      return;
    }

    this.trigger = trigger || document.activeElement;
    this.content.replaceChildren();
    this.content.append(this.buildContent(product));

    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  },

  close() {
    if (this.dialog?.open) {
      this.dialog.close();
    }
  },

  buildContent(product) {
    const fragment = document.createDocumentFragment();

    // Шапка окна
    const header = document.createElement('div');
    header.className = 'quick-view__header';
    const title = document.createElement('h2');
    title.className = 'quick-view__title';
    title.id = 'quick-view-title';
    title.textContent = product.title;
    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'order-dialog__close';
    closeButton.dataset.modalClose = '';
    closeButton.setAttribute('aria-label', 'Закрыть окно просмотра');
    closeButton.append(createIcon(ICONS.close, true));
    header.append(title, closeButton);
    fragment.append(header);

    // Тело окна: изображение + информация
    const body = document.createElement('div');
    body.className = 'quick-view__body';

    body.append(
      createProductPicture(product, {
        sizes: '(min-width: 768px) 260px, 100vw',
        eager: true,
        className: 'product-card__image quick-view__image',
      }),
    );

    const info = document.createElement('div');
    info.className = 'quick-view__info';

    if (product.badge) {
      const badge = document.createElement('span');
      badge.className = 'product-card__badge product-card__badge--static';
      badge.textContent = BADGES[product.badge];
      info.append(badge);
    }

    const rating = document.createElement('p');
    rating.className = 'product-card__rating';
    const roundedRating = Math.round(product.rating);
    const stars = document.createElement('span');
    stars.className = 'product-card__stars';
    stars.setAttribute('aria-hidden', 'true');
    stars.textContent = '★'.repeat(roundedRating) + '☆'.repeat(5 - roundedRating);
    const ratingValue = document.createElement('span');
    ratingValue.className = 'product-card__rating-value';
    ratingValue.textContent = ` ${product.rating.toFixed(1).replace('.', ',')} · ${product.reviews} ${plural(product.reviews, ['отзыв', 'отзыва', 'отзывов'])}`;
    rating.append(stars, ratingValue);
    info.append(rating);

    const status = document.createElement('p');
    status.className = product.isAvailable
      ? 'product-card__status'
      : 'product-card__status product-card__status--out';
    status.textContent = product.isAvailable ? 'В наличии' : 'Под заказ';
    info.append(status);

    const description = document.createElement('p');
    description.className = 'quick-view__description';
    description.textContent = product.description;
    info.append(description);

    const category = document.createElement('p');
    category.className = 'quick-view__category';
    category.textContent = `Категория: ${CATEGORIES[product.category] || product.category}`;
    info.append(category);

    const price = document.createElement('p');
    price.className = 'product-card__price quick-view__price';
    if (product.oldPrice) {
      const oldPrice = document.createElement('s');
      oldPrice.className = 'product-card__old-price';
      oldPrice.textContent = formatPrice(product.oldPrice);
      price.append(oldPrice, document.createTextNode(' '));
    }
    const priceValue = document.createElement('span');
    priceValue.className = 'product-card__price-value';
    priceValue.textContent = formatPrice(product.price);
    price.append(createVisuallyHidden('Цена: '), priceValue);
    info.append(price);

    const actions = document.createElement('div');
    actions.className = 'quick-view__actions';

    const addButton = document.createElement('button');
    addButton.type = 'button';
    addButton.className = 'button button--primary';
    addButton.dataset.action = 'add-to-cart';
    addButton.dataset.id = product.id;
    addButton.textContent = product.isAvailable ? 'В корзину' : 'Нет в наличии';
    addButton.disabled = !product.isAvailable;

    const favoriteButton = createIconButton(
      'icon-button product-card__favorite',
      `Добавить в избранное: ${product.title}`,
      ICONS.heart,
      { action: 'toggle-favorite', id: product.id },
    );
    Favorites.syncButton(favoriteButton);

    const detailsLink = document.createElement('a');
    detailsLink.className = 'button button--secondary';
    detailsLink.href = `product.html?id=${product.id}`;
    detailsLink.textContent = 'Подробнее';

    actions.append(addButton, favoriteButton, detailsLink);
    info.append(actions);
    body.append(info);
    fragment.append(body);

    return fragment;
  },
};

/* ===============================
 * Всплывающее уведомление (вместо alert())
 * =============================== */
const Toast = {
  timer: null,

  show(text) {
    const region = document.getElementById('toast-region');
    if (!region) {
      return;
    }

    region.replaceChildren();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = text;
    region.append(toast);

    // Класс появляется на следующем кадре, чтобы сработал transition
    window.requestAnimationFrame(() => toast.classList.add('toast--visible'));

    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      toast.classList.remove('toast--visible');
      window.setTimeout(() => toast.remove(), 300);
    }, 2600);
  },
};
