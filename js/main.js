/* ============================================================
   js/main.js — интерактивность проекта (КР №1 + доработки КР №3)
   Вся логика построена как прогрессивное улучшение: без JavaScript
   навигация и фильтры остаются видимыми, формы отправляются нативно.
   ============================================================ */

/* ===============================
   1. Данные товаров
   =============================== */
const IMAGE_WIDTHS = [480, 640, 960];

const PRODUCTS = {
  1: {
    title: 'Орущий чел',
    description:
      'Громкий товар для громких покупок. Орущий чел — идеальный выбор для тех, кто хочет выразить свои эмоции максимально громко.',
    price: 'Цена: 2 руб.',
    image: 'images/products/product-1-640.jpg',
    imageBase: 'images/products/product-1',
    alt: 'Орущий чел — учебный товар: жёлтый мультяшный персонаж в камуфляжной каске',
    badge: 'Хит',
    badgeClass: 'product-card--discount',
    specs: [
      ['Категория', 'Учебные товары'],
      ['Артикул', 'SP-HIT-0001'],
      ['Вес', '1 кг'],
      ['Гарантия', '12 месяцев'],
      ['Наличие', 'В наличии на складе'],
    ],
  },
  2: {
    title: 'Как я после 15 октября',
    description:
      'Состояние, знакомое каждому. Товар для тех, кто понимает и ценит учебную нагрузку середины семестра.',
    price: 'Цена: 890 руб.',
    image: 'images/products/product-2-640.jpg',
    imageBase: 'images/products/product-2',
    alt: 'Как я после 15 октября — учебный товар: удивлённый молодой человек в очках рядом с надписью 2pp',
    badge: 'Новинка',
    badgeClass: 'product-card--new',
    specs: [
      ['Категория', 'Учебные товары'],
      ['Артикул', 'SP-NEW-0002'],
      ['Вес', '0,8 кг'],
      ['Гарантия', '12 месяцев'],
      ['Наличие', 'Под заказ, 3 дня'],
    ],
  },
  3: {
    title: 'Угарный пхп чувак',
    description:
      'Товар для настоящих backend-разработчиков. PHP — это не диагноз, это образ жизни.',
    price: 'Цена: 999 руб.',
    image: 'images/products/product-3-640.jpg',
    imageBase: 'images/products/product-3',
    alt: 'Угарный пхп чувак — учебный товар: слон в свитере работает за ноутбуком в кафе',
    badge: 'Выбор редакции',
    badgeClass: 'product-card--featured',
    specs: [
      ['Категория', 'Учебные товары'],
      ['Артикул', 'SP-BACK-0003'],
      ['Вес', '1,2 кг'],
      ['Гарантия', '12 месяцев'],
      ['Наличие', 'В наличии на складе'],
    ],
  },
};

/* ===============================
   2. Общие утилиты
   =============================== */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/** Русское склонение: 1 товар, 2 товара, 5 товаров */
const plural = (count, [one, few, many]) => {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return one;
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return few;
  }

  return many;
};

/** Формирует srcset для набора ширин: base-480.jpg 480w, base-640.jpg 640w, … */
const buildSrcset = (base, extension) =>
  IMAGE_WIDTHS.map((width) => `${base}-${width}.${extension} ${width}w`).join(', ');

/**
 * Подсвечивает ошибочные поля формы и возвращает результат проверки.
 * @param {HTMLFormElement} form
 * @returns {boolean}
 */
const validateForm = (form) => {
  const formElements = Array.from(form.elements).filter(
    (element) => element.willValidate,
  );

  formElements.forEach((element) => {
    element.removeAttribute('aria-invalid');
  });

  if (form.checkValidity()) {
    return true;
  }

  let firstInvalid = null;

  formElements.forEach((element) => {
    if (!element.checkValidity()) {
      element.setAttribute('aria-invalid', 'true');

      if (!firstInvalid) {
        firstInvalid = element;
      }
    }
  });

  if (firstInvalid) {
    firstInvalid.reportValidity();
    firstInvalid.focus();
  }

  return false;
};

/**
 * Показывает сообщение об успешной отправке и переводит на него фокус,
 * чтобы скринридер его озвучил (role="status").
 * @param {HTMLElement | null} message
 */
const showSuccessMessage = (message) => {
  if (!message) {
    return;
  }

  message.hidden = false;
  message.focus();
  message.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

const DESKTOP_QUERY = window.matchMedia('(min-width: 1024px)');

/* ===============================
   3. Мобильная навигация (бургер)
   Кнопка скрыта атрибутом hidden в HTML и показывается только здесь,
   поэтому без JavaScript меню остаётся всегда раскрытым.
   =============================== */
const initMobileNav = () => {
  const header = $('.site-header');
  const toggle = $('.site-nav__toggle');
  const nav = $('#site-nav');

  if (!header || !toggle || !nav) {
    return;
  }

  const toggleText = $('.site-nav__toggle-text', toggle);

  header.classList.add('site-header--js');
  toggle.hidden = false;

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('site-header--nav-open', open);

    if (toggleText) {
      toggleText.textContent = open ? 'Закрыть' : 'Меню';
    }
  };

  toggle.addEventListener('click', () => {
    setOpen(!isOpen());
  });

  // После перехода по пункту меню сворачиваем его
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      setOpen(false);
    }
  });

  // Esc закрывает меню и возвращает фокус на кнопку
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  // При переходе на десктопную ширину меню всегда раскрыто
  const handleBreakpoint = () => {
    if (DESKTOP_QUERY.matches) {
      setOpen(false);
    }
  };

  if (typeof DESKTOP_QUERY.addEventListener === 'function') {
    DESKTOP_QUERY.addEventListener('change', handleBreakpoint);
  } else {
    DESKTOP_QUERY.addListener(handleBreakpoint);
  }
};

/* ===============================
   4. Модальное окно заявки (order-dialog)
   Используется нативный <dialog>: фокус-ловушка, закрытие по Esc
   и блокировка фона предоставляются браузером.
   =============================== */
const initOrderDialog = () => {
  const dialog = $('#order-dialog');

  if (!dialog || typeof dialog.showModal !== 'function') {
    return;
  }

  const openButtons = $$('.product-card__button');
  const closeButton = $('#close-order-dialog');
  const cancelButton = $('#cancel-order-dialog');
  const selectedProductInput = $('#selected-product');
  const selectedProductText = $('#selected-product-text');
  const orderForm = $('#order-form');
  const successMessage = $('#success-message');
  let triggerButton = null;

  const closeDialog = () => {
    if (dialog.open) {
      dialog.close();
    }
  };

  openButtons.forEach((button) => {
    button.addEventListener('click', () => {
      triggerButton = button;
      const productName = button.dataset.product || '';

      if (selectedProductInput) {
        selectedProductInput.value = productName;
      }

      if (selectedProductText) {
        const nameElement = $('strong', selectedProductText);
        selectedProductText.hidden = !productName;

        if (nameElement) {
          nameElement.textContent = productName;
        }
      }

      if (successMessage) {
        successMessage.hidden = true;
      }

      dialog.showModal();
    });
  });

  if (closeButton) {
    closeButton.addEventListener('click', closeDialog);
  }

  if (cancelButton) {
    cancelButton.addEventListener('click', closeDialog);
  }

  // Клик по затемнённой области вокруг окна (но не по его внутренним отступам)
  dialog.addEventListener('click', (event) => {
    const rect = dialog.getBoundingClientRect();
    const isInside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;

    if (!isInside) {
      closeDialog();
    }
  });

  // Возвращаем фокус на кнопку, которая открыла окно
  dialog.addEventListener('close', () => {
    if (triggerButton && document.activeElement === document.body) {
      triggerButton.focus();
    }
  });
};

/* ===============================
   5. Формы с валидацией (все form[data-validate])
   =============================== */
const initForms = () => {
  $$('form[data-validate]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const successMessage = $('#success-message');

      if (successMessage) {
        successMessage.hidden = true;
      }

      if (!validateForm(form)) {
        return;
      }

      form.reset();
      const dialog = form.closest('dialog');

      if (dialog && dialog.open) {
        dialog.close();
      }

      showSuccessMessage(successMessage);
    });
  });
};

/* ===============================
   6. Страница оформления заказа: предзаполнение товара (?id=)
   =============================== */
const initOrderPage = () => {
  const pageProductSelect = $('#page-order-product');
  const pageTopicSelect = $('#page-order-topic');

  if (!pageProductSelect) {
    return;
  }

  const productId = new URLSearchParams(window.location.search).get('id');

  if (productId && pageProductSelect.querySelector(`option[value="${productId}"]`)) {
    pageProductSelect.value = productId;

    if (pageTopicSelect) {
      pageTopicSelect.value = 'product';
    }
  }
};

/* ===============================
   7. Страница товара (product-detail): подстановка данных и
      responsive-изображений (srcset для <img> и <source>)
   =============================== */
const initProductPage = () => {
  const productTitle = $('#product-title');

  if (!productTitle) {
    return;
  }

  const productId = new URLSearchParams(window.location.search).get('id') || '1';
  const product = PRODUCTS[productId] || PRODUCTS['1'];

  const crumb = $('#product-crumb');
  const description = $('#product-description');
  const price = $('#product-price');
  const image = $('#product-image');
  const picture = $('#product-picture');
  const badge = $('#product-badge');
  const card = $('.product-detail__card');
  const orderButton = $('#product-order-button');
  const orderLink = $('#product-order-link');
  const specsTable = $('#product-specs');

  productTitle.textContent = product.title;
  document.title = `${product.title} — ShopProject`;

  if (crumb) {
    crumb.textContent = product.title;
  }

  if (description) {
    description.textContent = product.description;
  }

  if (price) {
    price.textContent = product.price;
  }

  if (image) {
    image.src = product.image;
    image.srcset = buildSrcset(product.imageBase, 'jpg');
    image.alt = product.alt;
  }

  if (picture) {
    $$('source', picture).forEach((source) => {
      source.srcset = buildSrcset(product.imageBase, source.dataset.format || 'jpg');
    });
  }

  if (card) {
    card.className = `product-detail__card product-card ${product.badgeClass}`.trim();
  }

  if (badge) {
    badge.textContent = product.badge;
    badge.hidden = !product.badge;
  }

  if (orderButton) {
    orderButton.dataset.product = product.title;
  }

  if (orderLink) {
    orderLink.href = `order.html?id=${productId}`;
  }

  if (specsTable) {
    specsTable.replaceChildren();

    product.specs.forEach(([name, value]) => {
      const row = document.createElement('tr');
      const rowHeader = document.createElement('th');
      const cell = document.createElement('td');

      rowHeader.scope = 'row';
      rowHeader.textContent = name;
      cell.textContent = value;

      row.append(rowHeader, cell);
      specsTable.append(row);
    });
  }
};

/* ===============================
   8. Каталог: фильтры, сортировка, счётчик результатов,
      сворачивание фильтров на мобильных
   =============================== */
const initCatalog = () => {
  const filtersForm = $('#catalog-filters-form');

  if (!filtersForm) {
    return;
  }

  const grid = $('#catalog-grid');
  const cards = $$('.product-card', grid);
  const originalOrder = cards.slice();
  const categoryInputs = $$('input[name="category"]', filtersForm);
  const priceFromInput = $('#price-from');
  const priceToInput = $('#price-to');
  const resultsElement = $('#catalog-results');
  const emptyMessage = $('#catalog-empty');
  const sortSelect = $('#catalog-sort');
  const filtersPanel = $('#catalog-filters');
  const filtersToggle = $('#catalog-filters-toggle');

  const applyFilters = () => {
    const selected = categoryInputs.find((input) => input.checked);
    const selectedCategory = selected ? selected.value : 'all';
    const priceFrom = Number.parseInt(priceFromInput?.value, 10);
    const priceTo = Number.parseInt(priceToInput?.value, 10);

    let visibleCount = 0;

    cards.forEach((card) => {
      const matchesCategory =
        selectedCategory === 'all' || card.dataset.category === selectedCategory;
      const cardPrice = Number.parseInt(card.dataset.price, 10);
      const matchesPriceFrom = Number.isNaN(priceFrom) || cardPrice >= priceFrom;
      const matchesPriceTo = Number.isNaN(priceTo) || cardPrice <= priceTo;
      const isVisible = matchesCategory && matchesPriceFrom && matchesPriceTo;

      card.hidden = !isVisible;

      if (isVisible) {
        visibleCount += 1;
      }
    });

    if (resultsElement) {
      const noun = plural(visibleCount, ['товар', 'товара', 'товаров']);
      resultsElement.textContent =
        visibleCount === 0
          ? 'Товары не найдены'
          : `Показано ${visibleCount} ${noun}`;
    }

    if (emptyMessage) {
      emptyMessage.hidden = visibleCount > 0;
    }
  };

  const applySort = () => {
    if (!sortSelect || !grid) {
      return;
    }

    const comparators = {
      default: null,
      'price-asc': (a, b) => Number(a.dataset.price) - Number(b.dataset.price),
      'price-desc': (a, b) => Number(b.dataset.price) - Number(a.dataset.price),
      'name-asc': (a, b) =>
        a.dataset.name.localeCompare(b.dataset.name, 'ru', { sensitivity: 'base' }),
    };

    const comparator = comparators[sortSelect.value];
    const sorted = comparator ? cards.slice().sort(comparator) : originalOrder;

    sorted.forEach((card) => grid.append(card));
  };

  filtersForm.addEventListener('submit', (event) => {
    event.preventDefault();
    applyFilters();

    // На мобильных после применения фильтров сворачиваем панель,
    // чтобы сразу увидеть результат
    if (filtersPanel && filtersToggle && !DESKTOP_QUERY.matches) {
      setFiltersOpen(false);
    }
  });

  filtersForm.addEventListener('change', applyFilters);
  // Мгновенная фильтрация при вводе цены (не ждём потери фокуса)
  filtersForm.addEventListener('input', applyFilters);

  filtersForm.addEventListener('reset', () => {
    window.setTimeout(() => {
      applyFilters();

      if (sortSelect) {
        sortSelect.value = 'default';
        applySort();
      }
    }, 0);
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', applySort);
  }

  // Мобильная панель фильтров: кнопка «Фильтры» раскрывает/скрывает aside.
  // Без JavaScript (кнопка hidden) фильтры видны всегда.
  const setFiltersOpen = (open) => {
    if (!filtersPanel || !filtersToggle) {
      return;
    }

    filtersPanel.hidden = !open;
    filtersToggle.setAttribute('aria-expanded', String(open));
  };

  const syncFiltersWithViewport = () => {
    if (!filtersPanel || !filtersToggle) {
      return;
    }

    if (DESKTOP_QUERY.matches) {
      // Десктоп: фильтры всегда видны, кнопка скрыта
      filtersPanel.hidden = false;
      filtersToggle.hidden = true;
    } else {
      filtersToggle.hidden = false;
      setFiltersOpen(false);
    }
  };

  if (filtersToggle) {
    filtersToggle.addEventListener('click', () => {
      const willOpen = filtersPanel.hidden;
      setFiltersOpen(willOpen);

      if (willOpen) {
        const firstControl = $('input, select, button', filtersPanel);
        firstControl?.focus();
      }
    });
  }

  if (typeof DESKTOP_QUERY.addEventListener === 'function') {
    DESKTOP_QUERY.addEventListener('change', syncFiltersWithViewport);
  } else {
    DESKTOP_QUERY.addListener(syncFiltersWithViewport);
  }

  syncFiltersWithViewport();
  applyFilters();
};

/* ===============================
   9. Кнопка «Наверх» (scroll-top-btn)
   =============================== */
const initScrollTop = () => {
  const scrollTopButton = $('.scroll-top-btn');

  if (!scrollTopButton) {
    return;
  }

  scrollTopButton.addEventListener('click', (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
};

/* ===============================
   10. Инициализация
   =============================== */
initMobileNav();
initOrderDialog();
initForms();
initOrderPage();
initProductPage();
initCatalog();
initScrollTop();
