/* ============================================================
   js/catalog.js — каталог и страница товара (КР №4)
   • вспомогательные функции (цена, склонения, иконки, <picture>);
   • создание карточки товара через createElement/textContent/classList/append;
   • Catalog: поиск (input), фильтр по категории (change), сортировка,
     пагинация, пустое состояние, счётчик результатов;
   • initProductPage(): карточка товара по ?id=, таблица характеристик,
     «похожие товары».
   innerHTML не используется нигде: пользовательские данные (поисковый
   запрос, значения полей) выводятся только через textContent.
   ============================================================ */

/* ===============================
   1. Вспомогательные функции
   =============================== */
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Пути для inline-SVG-икнок (создаются через createElementNS). */
const ICONS = {
  heart: [
    'M12 21s-7.5-4.6-9.5-9.3C1.1 8.2 3.4 4.5 7 4.5c2 0 3.4 1.1 5 2.8 1.6-1.7 3-2.8 5-2.8 3.6 0 5.9 3.7 4.5 7.2C19.5 16.4 12 21 12 21z',
  ],
  eye: [
    'M12 5C7 5 3 9.5 2 12c1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  ],
  cart: ['M3 3h2l2.4 11.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 7H6.2', 'M9 19.5v.5', 'M17 19.5v.5'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M20 20l-4-4'],
  moon: ['M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z'],
  sun: [
    'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    'M12 2v2',
    'M12 20v2',
    'M2 12h2',
    'M20 12h2',
    'M4.9 4.9l1.4 1.4',
    'M17.7 17.7l1.4 1.4',
    'M4.9 19.1l1.4-1.4',
    'M17.7 6.3l1.4-1.4',
  ],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12l5 5L20 7'],
  box: ['M3 7l9-4 9 4v10l-9 4-9-4z', 'M3 7l9 4 9-4', 'M12 11v10'],
};

/**
 * Создаёт SVG-иконку из массива path-данных.
 * @param {string[]} paths
 * @param {boolean} isStroke — рисовать контуром, а не заливкой
 * @returns {SVGSVGElement}
 */
const createIcon = (paths, isStroke = false) => {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('icon');

  if (isStroke) {
    svg.classList.add('icon--stroke');
  }

  paths.forEach((d) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  });

  return svg;
};

/** 1490 -> "1 490 руб." */
const formatPrice = (value) => `${Number(value).toLocaleString('ru-RU')} руб.`;

/** Русское склонение: plural(3, ['товар', 'товара', 'товаров']) -> "товара" */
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

/** Нормализация для поиска: нижний регистр, без "ё", без лишних пробелов. */
const normalizeText = (text) =>
  String(text)
    .toLowerCase()
    .replace(/ё/g, 'е')
    .trim();

/** Элемент с текстом, доступным только скринридерам. */
const createVisuallyHidden = (text) => {
  const element = document.createElement('span');
  element.className = 'visually-hidden';
  element.textContent = text;
  return element;
};

/** srcset для набора ширин: base-480.jpg 480w, base-640.jpg 640w, … */
const buildSrcset = (base, extension) =>
  IMAGE_WIDTHS.map((width) => `${base}-${width}.${extension} ${width}w`).join(', ');

/**
 * Создаёт <picture> с источниками AVIF и WebP и <img> (JPEG) с srcset/sizes.
 * @param {object} product
 * @param {{ sizes?: string, eager?: boolean, className?: string }} options
 */
const createProductPicture = (product, options = {}) => {
  const {
    sizes = '(min-width: 1024px) 360px, (min-width: 480px) 45vw, 100vw',
    eager = false,
    className = 'product-card__image',
  } = options;

  const picture = document.createElement('picture');
  picture.classList.add('product-card__picture');

  ['avif', 'webp'].forEach((format) => {
    const source = document.createElement('source');
    source.type = `image/${format}`;
    source.srcset = buildSrcset(product.image, format);
    source.sizes = sizes;
    picture.append(source);
  });

  const image = document.createElement('img');
  image.className = className;
  image.src = `${product.image}-640.jpg`;
  image.srcset = buildSrcset(product.image, 'jpg');
  image.sizes = sizes;
  image.width = 640;
  image.height = 640;
  image.alt = product.alt;
  image.loading = eager ? 'eager' : 'lazy';
  image.decoding = 'async';

  if (eager) {
    image.setAttribute('fetchpriority', 'high');
  }

  picture.append(image);
  return picture;
};

/** Кнопка-иконка с доступным именем. */
const createIconButton = (className, label, iconPaths, dataset = {}, isStroke = false) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  Object.entries(dataset).forEach(([key, value]) => {
    button.dataset[key] = value;
  });
  // Линейные иконки (+, −, корзина, крестик) рисуем контуром, залитые (сердце, глаз) — заливкой
  button.append(createIcon(iconPaths, isStroke));
  return button;
};

/* ===============================
   2. Карточка товара (создаётся только через JavaScript)
   =============================== */
const createProductCard = (product) => {
  const card = document.createElement('article');
  card.className = 'product-card';
  card.dataset.id = product.id;
  card.dataset.category = product.category;
  card.dataset.price = product.price;
  card.dataset.name = product.title;

  if (product.badge) {
    card.classList.add(BADGE_CLASSES[product.badge]);
  }

  if (!product.isAvailable) {
    card.classList.add('product-card--unavailable');
  }

  if (product.badge) {
    const badge = document.createElement('span');
    badge.className = 'product-card__badge';
    badge.textContent = BADGES[product.badge];
    card.append(badge);
  }

  // Изображение — ссылка на страницу товара
  const imageLink = document.createElement('a');
  imageLink.className = 'product-card__image-link';
  imageLink.href = `product.html?id=${product.id}`;
  imageLink.setAttribute('aria-label', `${product.title}: открыть страницу товара`);
  imageLink.append(createProductPicture(product));
  card.append(imageLink);

  // Рейтинг: звёзды + значение + количество отзывов
  const rating = document.createElement('p');
  rating.className = 'product-card__rating';
  const roundedRating = Math.round(product.rating);
  const stars = document.createElement('span');
  stars.className = 'product-card__stars';
  stars.setAttribute('aria-hidden', 'true');
  stars.textContent = '★'.repeat(roundedRating) + '☆'.repeat(5 - roundedRating);
  const ratingValue = document.createElement('span');
  ratingValue.className = 'product-card__rating-value';
  ratingValue.textContent = product.rating.toFixed(1).replace('.', ',');
  const reviews = document.createElement('span');
  reviews.className = 'product-card__reviews';
  reviews.textContent = `${product.reviews} ${plural(product.reviews, ['отзыв', 'отзыва', 'отзывов'])}`;
  rating.append(stars, ratingValue, reviews);
  card.append(rating);

  // Заголовок — ссылка на страницу товара
  const title = document.createElement('h3');
  title.className = 'product-card__title';
  const titleLink = document.createElement('a');
  titleLink.href = `product.html?id=${product.id}`;
  titleLink.textContent = product.title;
  title.append(titleLink);
  card.append(title);

  // Наличие
  const status = document.createElement('p');
  status.className = product.isAvailable
    ? 'product-card__status'
    : 'product-card__status product-card__status--out';
  status.textContent = product.isAvailable ? 'В наличии' : 'Под заказ';
  card.append(status);

  const description = document.createElement('p');
  description.className = 'product-card__description';
  description.textContent = product.description;
  card.append(description);

  // Цена (и старая цена, если есть скидка)
  const price = document.createElement('p');
  price.className = 'product-card__price';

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
  card.append(price);

  // Действия: в корзину, в избранное, быстрый просмотр
  const actions = document.createElement('div');
  actions.className = 'product-card__actions';

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'button button--primary product-card__button';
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

  const viewButton = createIconButton(
    'icon-button product-card__quick-view',
    `Быстрый просмотр: ${product.title}`,
    ICONS.eye,
    { action: 'quick-view', id: product.id },
  );

  actions.append(addButton, favoriteButton, viewButton);
  card.append(actions);

  return card;
};

/** Очищает контейнер и выводит в него карточки. */
const renderProductCards = (container, items) => {
  container.replaceChildren();
  items.forEach((product) => container.append(createProductCard(product)));
};

/** Главная страница: блок «Популярные товары» — хиты и выбор редакции из data.js. */
const initPopularProducts = () => {
  const grid = document.getElementById('popular-grid');

  if (!grid) {
    return;
  }

  const popular = products.filter((product) => product.badge === 'hit' || product.badge === 'choice');
  renderProductCards(grid, popular);
};

/* ===============================
   3. Каталог: состояние, поиск, фильтрация, сортировка, пагинация
   =============================== */
const Catalog = {
  pageSize: 6,

  state: {
    query: '',
    category: 'all',
    sort: 'default',
    favoritesOnly: false,
    page: 1,
  },

  elements: {},

  comparators: {
    default: null,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    title: (a, b) => a.title.localeCompare(b.title, 'ru'),
  },

  init() {
    const grid = document.getElementById('catalog-grid');

    if (!grid) {
      return;
    }

    this.elements = {
      grid,
      search: document.getElementById('catalog-search'),
      category: document.getElementById('catalog-category'),
      sort: document.getElementById('catalog-sort'),
      favoritesOnly: document.getElementById('catalog-favorites-only'),
      results: document.getElementById('catalog-results'),
      empty: document.getElementById('catalog-empty'),
      emptyText: document.getElementById('catalog-empty-text'),
      pagination: document.getElementById('catalog-pagination'),
      // Кнопок сброса может быть несколько: в панели и в пустом состоянии
      resetButtons: document.querySelectorAll('[data-catalog-reset]'),
    };

    this.fillCategoryOptions();

    // Ссылка «Избранное» из шапки ведёт на catalog.html#favorites —
    // сразу включаем фильтр «только избранное»
    if (window.location.hash === '#favorites' && this.elements.favoritesOnly) {
      this.elements.favoritesOnly.checked = true;
      this.state.favoritesOnly = true;
    }

    const { search, category, sort, favoritesOnly, resetButtons } = this.elements;

    // Поиск реагирует на каждый ввод символа
    search?.addEventListener('input', (event) => {
      this.state.query = event.target.value;
      this.state.page = 1;
      this.render();
    });

    category?.addEventListener('change', (event) => {
      this.state.category = event.target.value;
      this.state.page = 1;
      this.render();
    });

    sort?.addEventListener('change', (event) => {
      this.state.sort = event.target.value;
      this.render();
    });

    favoritesOnly?.addEventListener('change', (event) => {
      this.state.favoritesOnly = event.target.checked;
      this.state.page = 1;
      this.render();
    });

    resetButtons.forEach((button) => {
      button.addEventListener('click', () => this.reset());
    });

    this.render();
  },

  /** Варианты фильтра берутся из справочника CATEGORIES — значения всегда совпадают. */
  fillCategoryOptions() {
    const select = this.elements.category;
    if (!select) {
      return;
    }

    Object.entries(CATEGORIES).forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      select.append(option);
    });
  },

  /** Поиск + категория + «только избранное». Исходный массив не меняется. */
  filterProducts() {
    const query = normalizeText(this.state.query);

    return products.filter((product) => {
      const matchesQuery = !query || normalizeText(product.title).includes(query);
      const matchesCategory =
        this.state.category === 'all' || product.category === this.state.category;
      const matchesFavorites = !this.state.favoritesOnly || Favorites.has(product.id);

      return matchesQuery && matchesCategory && matchesFavorites;
    });
  },

  /** Сортировка КОПИИ массива ([...items]), чтобы не ломать исходный порядок. */
  sortProducts(items) {
    const comparator = this.comparators[this.state.sort];
    return comparator ? [...items].sort(comparator) : items;
  },

  getVisibleProducts() {
    return this.sortProducts(this.filterProducts());
  },

  render() {
    const { grid, results, empty, emptyText, pagination } = this.elements;
    const filtered = this.getVisibleProducts();
    const totalPages = Math.max(1, Math.ceil(filtered.length / this.pageSize));

    if (this.state.page > totalPages) {
      this.state.page = totalPages;
    }

    const start = (this.state.page - 1) * this.pageSize;
    const pageItems = filtered.slice(start, start + this.pageSize);

    renderProductCards(grid, pageItems);
    grid.hidden = filtered.length === 0;

    if (results) {
      results.textContent =
        filtered.length === 0
          ? 'Ничего не найдено'
          : `Найдено ${filtered.length} ${plural(filtered.length, ['товар', 'товара', 'товаров'])} из ${products.length}`;
    }

    if (empty) {
      empty.hidden = filtered.length > 0;

      if (emptyText) {
        // Пользовательский запрос выводится через textContent — безопасно
        emptyText.textContent = this.state.favoritesOnly
          ? 'В избранном пока нет товаров или под выбранные условия ничего не подошло.'
          : this.state.query.trim()
            ? `По запросу «${this.state.query.trim()}» ничего не найдено. Попробуйте изменить запрос или сбросить фильтры.`
            : 'Под выбранные условия ничего не подошло. Попробуйте сбросить фильтры.';
      }
    }

    this.renderPagination(totalPages);
  },

  renderPagination(totalPages) {
    const pagination = this.elements.pagination;
    if (!pagination) {
      return;
    }

    pagination.replaceChildren();
    pagination.hidden = totalPages <= 1;

    for (let page = 1; page <= totalPages; page += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pagination__button';
      button.textContent = String(page);

      if (page === this.state.page) {
        button.classList.add('pagination__button--current');
        button.setAttribute('aria-current', 'page');
      }

      button.addEventListener('click', () => {
        this.state.page = page;
        this.render();
        this.elements.grid?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      pagination.append(button);
    }
  },

  reset() {
    this.state = { ...this.state, query: '', category: 'all', sort: 'default', favoritesOnly: false, page: 1 };
    const { search, category, sort, favoritesOnly } = this.elements;

    if (search) search.value = '';
    if (category) category.value = 'all';
    if (sort) sort.value = 'default';
    if (favoritesOnly) favoritesOnly.checked = false;

    this.render();
  },

  /** Изменение избранного может повлиять на выдачу, если включён фильтр «только избранное». */
  refreshIfFavoritesOnly() {
    if (this.state.favoritesOnly && this.elements.grid) {
      this.render();
    }
  },
};

/* ===============================
   4. Страница товара (product.html?id=N)
   =============================== */
const initProductPage = () => {
  const container = document.getElementById('product-detail');
  if (!container) {
    return;
  }

  const idParam = Number(new URLSearchParams(window.location.search).get('id'));
  const product = products.find((item) => item.id === idParam) || products[0];

  const crumb = document.getElementById('product-crumb');
  if (crumb) {
    crumb.textContent = product.title;
  }
  document.title = `${product.title} — ShopProject`;

  // ----- Левая колонка: карточка товара -----
  const card = document.createElement('div');
  card.className = 'product-detail__card product-card';
  if (product.badge) {
    card.classList.add(BADGE_CLASSES[product.badge]);
  }
  card.dataset.id = product.id;

  if (product.badge) {
    const badge = document.createElement('span');
    badge.className = 'product-card__badge';
    badge.textContent = BADGES[product.badge];
    card.append(badge);
  }

  card.append(
    createProductPicture(product, {
      sizes: '(min-width: 1024px) 50vw, 100vw',
      eager: true,
      className: 'product-card__image product-detail__image',
    }),
  );

  const title = document.createElement('h1');
  title.className = 'product-card__title';
  title.textContent = product.title;
  card.append(title);

  const rating = document.createElement('p');
  rating.className = 'product-card__rating product-card__rating--large';
  const roundedRating = Math.round(product.rating);
  const stars = document.createElement('span');
  stars.className = 'product-card__stars';
  stars.setAttribute('aria-hidden', 'true');
  stars.textContent = '★'.repeat(roundedRating) + '☆'.repeat(5 - roundedRating);
  const ratingValue = document.createElement('span');
  ratingValue.className = 'product-card__rating-value';
  ratingValue.textContent = ` ${product.rating.toFixed(1).replace('.', ',')} · ${product.reviews} ${plural(product.reviews, ['отзыв', 'отзыва', 'отзывов'])}`;
  rating.append(stars, ratingValue);
  card.append(rating);

  const status = document.createElement('p');
  status.className = product.isAvailable
    ? 'product-card__status'
    : 'product-card__status product-card__status--out';
  status.textContent = product.isAvailable ? 'В наличии' : 'Под заказ';
  card.append(status);

  const description = document.createElement('p');
  description.className = 'product-card__description';
  description.textContent = product.description;
  card.append(description);

  const price = document.createElement('p');
  price.className = 'product-card__price product-detail__price';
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
  card.append(price);

  const category = document.createElement('p');
  category.className = 'product-detail__category';
  category.append(
    createVisuallyHidden('Категория: '),
    document.createTextNode(CATEGORIES[product.category] || product.category),
  );
  card.append(category);

  const actions = document.createElement('div');
  actions.className = 'product-detail__actions';

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'button button--primary';
  addButton.dataset.action = 'add-to-cart';
  addButton.dataset.id = product.id;
  addButton.textContent = product.isAvailable ? 'В корзину' : 'Нет в наличии';
  addButton.disabled = !product.isAvailable;

  const favoriteButton = createIconButton(
    'icon-button icon-button--labeled product-detail__favorite',
    `Добавить в избранное: ${product.title}`,
    ICONS.heart,
    { action: 'toggle-favorite', id: product.id },
  );

  const cartLink = document.createElement('a');
  cartLink.className = 'button button--secondary';
  cartLink.href = 'cart.html';
  cartLink.append(createIcon(ICONS.cart, true), document.createTextNode('Перейти в корзину'));

  actions.append(addButton, favoriteButton, cartLink);
  card.append(actions);

  // ----- Правая колонка: характеристики -----
  const specsSection = document.createElement('section');
  specsSection.className = 'section product-detail__specs';
  specsSection.setAttribute('aria-labelledby', 'product-specs-title');

  const specsTitle = document.createElement('h2');
  specsTitle.className = 'section__title';
  specsTitle.id = 'product-specs-title';
  specsTitle.textContent = 'Характеристики';

  const tableWrapper = document.createElement('div');
  tableWrapper.className = 'table-wrapper';

  const table = document.createElement('table');
  table.className = 'product-table';

  const caption = document.createElement('caption');
  caption.className = 'product-table__caption';
  caption.textContent = `Характеристики товара «${product.title}»`;
  table.append(caption);

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  ['Параметр', 'Значение'].forEach((text) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = text;
    headRow.append(th);
  });
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement('tbody');
  const specRows = [
    ['Категория', CATEGORIES[product.category] || product.category],
    ['Наличие', product.isAvailable ? 'В наличии' : 'Под заказ'],
    ...product.specs,
  ];
  specRows.forEach(([name, value]) => {
    const row = document.createElement('tr');
    const rowHeader = document.createElement('th');
    rowHeader.scope = 'row';
    rowHeader.textContent = name;
    const cell = document.createElement('td');
    cell.textContent = value;
    row.append(rowHeader, cell);
    tbody.append(row);
  });
  table.append(tbody);
  tableWrapper.append(table);

  specsSection.append(specsTitle, tableWrapper);
  container.replaceChildren(card, specsSection);

  // ----- Похожие товары: та же категория, без текущего -----
  const relatedGrid = document.getElementById('related-grid');
  const relatedSection = document.getElementById('related');

  if (relatedGrid && relatedSection) {
    const related = products.filter(
      (item) => item.category === product.category && item.id !== product.id,
    );
    relatedSection.hidden = related.length === 0;
    renderProductCards(relatedGrid, related);
  }
};
