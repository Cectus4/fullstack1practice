/* ============================================================
   js/main.js — общая инициализация проекта (КР №4)
   Подключается ПОСЛЕДНИМ. Запускает:
   • тему оформления (сохранение выбора в localStorage);
   • мобильное меню (бургер);
   • избранное, корзину, каталог, страницу товара, модальное окно, формы;
   • делегированные обработчики действий (добавить в корзину,
     избранное, быстрый просмотр) — один обработчик на document
     вместо обработчиков на каждой карточке;
   • кнопку «Наверх» и год в подвале.
   Все элементы ищутся через querySelector с проверкой существования,
   поэтому на страницах без нужных блоков ошибок в консоли нет.
   =============================================================== */

const App = {
  /* ---------- Тема оформления ---------- */
  initTheme() {
    const root = document.documentElement;
    const button = document.querySelector('.theme-toggle');
    const label = button?.querySelector('.theme-toggle__label');

    const apply = (theme) => {
      root.dataset.theme = theme;

      if (button) {
        button.setAttribute('aria-pressed', String(theme === 'dark'));
      }

      if (label) {
        label.textContent = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
      }
    };

    let saved = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEYS.theme);
    } catch (error) {
      saved = null;
    }

    apply(saved === 'dark' ? 'dark' : 'light');

    button?.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply(next);

      try {
        window.localStorage.setItem(STORAGE_KEYS.theme, next);
      } catch (error) {
        // хранилище недоступно — тема действует до перезагрузки
      }
    });
  },

  /* ---------- Мобильное меню ---------- */
  initMobileNav() {
    const header = document.querySelector('.site-header');
    const toggle = document.querySelector('.site-nav__toggle');
    const nav = document.getElementById('site-nav');

    if (!header || !toggle || !nav) {
      return;
    }

    const toggleText = toggle.querySelector('.site-nav__toggle-text');
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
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

    toggle.addEventListener('click', () => setOpen(!isOpen()));

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    desktopQuery.addEventListener('change', () => {
      if (desktopQuery.matches) {
        setOpen(false);
      }
    });
  },

  /* ---------- Делегированные действия с data-action ---------- */
  initActions() {
    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button || button.disabled) {
        return;
      }

      const id = Number(button.dataset.id);
      const product = products.find((item) => item.id === id);

      if (!product) {
        return;
      }

      switch (button.dataset.action) {
        case 'add-to-cart': {
          const added = Cart.add(id);
          const wasOpen = Modal.dialog?.open;

          if (added) {
            Toast.show(`«${product.title}» добавлен в корзину`);
            document.querySelectorAll('.cart-link').forEach((link) => {
              link.classList.remove('cart-link--bump');
              // перезапуск CSS-анимации
              void link.offsetWidth;
              link.classList.add('cart-link--bump');
            });

            if (wasOpen) {
              Modal.close();
            }
          }

          break;
        }

        case 'toggle-favorite': {
          const isActive = Favorites.toggle(id);
          Toast.show(
            isActive
              ? `«${product.title}» добавлен в избранное`
              : `«${product.title}» убран из избранного`,
          );
          break;
        }

        case 'quick-view':
          Modal.open(product, button);
          break;

        default:
          break;
      }
    });
  },

  /* ---------- Кнопка «Наверх» ---------- */
  initScrollTop() {
    const button = document.querySelector('.scroll-top-btn');

    button?.addEventListener('click', (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  },

  /* ---------- Год в подвале ---------- */
  initFooterYear() {
    document.querySelectorAll('[data-year]').forEach((element) => {
      element.textContent = String(new Date().getFullYear());
    });
  },
};

document.addEventListener('DOMContentLoaded', () => {
  App.initTheme();
  App.initMobileNav();
  Favorites.init();
  Cart.init();
  Catalog.init();
  initPopularProducts();
  initProductPage();
  Cart.initCartPage();
  Cart.initOrderSummary();
  Modal.init();
  Forms.init();
  App.initActions();
  App.initScrollTop();
  App.initFooterYear();
});
