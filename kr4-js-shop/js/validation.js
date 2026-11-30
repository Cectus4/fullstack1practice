/* ============================================================
   js/validation.js — валидация форм и отправка (КР №4)
   • Validation: правила для имени, e-mail, телефона, даты, select,
     сообщения, чекбокса и группы радио-кнопок;
   • ошибки создаются как <p class="field-error" role="alert"> рядом
     с полем, текст — только через textContent (пользовательские
     данные никогда не вставляются как HTML);
   • поле получает aria-invalid="true" и aria-describedby на ошибку;
   • Forms: обработка submit (preventDefault), повторная проверка при
     вводе, имитация отправки и сообщение об успехе на странице.
   alert() в проекте не используется.
   =============================================================== */

const Validation = {
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  phonePattern: /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/,

  /** Правила по значению data-validate у поля. Возвращают текст ошибки или ''. */
  rules: {
    name: (value) =>
      value.trim().length >= 2 ? '' : 'Введите имя — минимум 2 символа.',
    email: (value) =>
      Validation.emailPattern.test(value.trim())
        ? ''
        : 'Введите корректный e-mail, например ivan@mail.ru.',
    phone: (value) =>
      Validation.phonePattern.test(value.trim())
        ? ''
        : 'Телефон в формате +7 (900) 000-00-00.',
    date: (value) =>
      !value.trim() || !Number.isNaN(Date.parse(value)) ? '' : 'Некорректная дата.',
    select: (value) => (value.trim() !== '' ? '' : 'Выберите значение из списка.'),
    message: (value) =>
      value.trim().length >= 10 ? '' : 'Сообщение — минимум 10 символов.',
    checkbox: (checked) => (checked ? '' : 'Необходимо согласие на обработку данных.'),
  },

  /** Проверяет одно поле; для радио-кнопок — группу целиком один раз. */
  validateField(field, form) {
    const ruleName = field.dataset.validate;
    const rule = this.rules[ruleName];

    if (field.type === 'radio') {
      const group = Array.from(form.querySelectorAll(`input[type="radio"][name="${field.name}"]`));

      if (field !== group[0]) {
        return '';
      }

      return group.some((radio) => radio.checked)
        ? ''
        : field.dataset.validateMessage || 'Выберите один из вариантов.';
    }

    if (!rule) {
      return '';
    }

    const value = field.type === 'checkbox' ? field.checked : field.value;
    return rule(value);
  },

  /** Создаёт или находит элемент ошибки для поля. */
  getErrorElement(field) {
    let error = document.getElementById(`${field.id || field.name}-error`);

    if (!error) {
      error = document.createElement('p');
      error.className = 'field-error';
      error.id = `${field.id || field.name}-error`;
      error.setAttribute('role', 'alert');
      const container = field.closest('.order-form__field') || field.parentElement;
      container?.append(error);
    }

    return error;
  },

  showFieldError(field, message) {
    field.setAttribute('aria-invalid', 'true');
    const error = this.getErrorElement(field);
    error.textContent = message;

    const describedBy = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter(Boolean);

    if (!describedBy.includes(error.id)) {
      describedBy.push(error.id);
      field.setAttribute('aria-describedby', describedBy.join(' '));
    }
  },

  clearFieldError(field) {
    field.removeAttribute('aria-invalid');
    const error = document.getElementById(`${field.id || field.name}-error`);

    if (!error) {
      return;
    }

    error.remove();
    const describedBy = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== error.id);
    field.setAttribute('aria-describedby', describedBy.join(' '));
  },

  /** Проверяет всю форму: возвращает true, если ошибок нет. */
  validateForm(form) {
    const fields = Array.from(form.querySelectorAll('[data-validate]'));
    let firstInvalid = null;

    fields.forEach((field) => {
      this.clearFieldError(field);

      // Скрытые и выключенные поля не проверяем (например, товар выбран
      // автоматически из корзины, а поле выбора скрыто)
      if (field.disabled || field.closest('[hidden]')) {
        return;
      }

      const message = this.validateField(field, form);

      if (message) {
        this.showFieldError(field, message);

        if (!firstInvalid) {
          firstInvalid = field;
        }
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }

    return true;
  },

  /** Повторная проверка одного поля при вводе (ошибка исчезает, когда поле стало валидным). */
  revalidateField(field) {
    const form = field.form;

    if (!form) {
      return;
    }

    // Для радио-группы ошибка привязана к первой кнопке группы
    if (field.type === 'radio') {
      const first = form.querySelector(`input[type="radio"][name="${field.name}"]`);

      if (
        first &&
        first.getAttribute('aria-invalid') === 'true' &&
        this.validateField(first, form) === ''
      ) {
        this.clearFieldError(first);
      }

      return;
    }

    if (!field.matches('[data-validate]') || field.getAttribute('aria-invalid') !== 'true') {
      return;
    }

    if (this.validateField(field, form) === '') {
      this.clearFieldError(field);
    }
  },

  clearForm(form) {
    form.querySelectorAll('[data-validate]').forEach((field) => this.clearFieldError(field));
  },
};

/* ===============================
 * Формы: заказ (order.html) и обратная связь (contacts.html)
 * =============================== */
const Forms = {
  sendingDelay: 900,

  init() {
    this.initOrderForm();
    this.initFeedbackForm();
  },

  /** Общее для обеих форм: submit, живая перепроверка, имитация отправки. */
  bindForm(form, onSuccess) {
    form.addEventListener('submit', (event) => {
      // Не перезагружаем страницу — обрабатываем отправку в JavaScript
      event.preventDefault();

      const message = document.getElementById('success-message');
      if (message) {
        message.hidden = true;
      }

      if (!Validation.validateForm(form)) {
        return;
      }

      this.simulateSending(form, () => {
        const summary = onSuccess(form);
        form.reset();
        Validation.clearForm(form);

        if (message) {
          message.textContent = summary;
          message.hidden = false;
          message.focus();
          message.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });

    form.addEventListener('input', (event) => Validation.revalidateField(event.target));
    form.addEventListener('change', (event) => Validation.revalidateField(event.target));
  },

  /** Имитация запроса к серверу: кнопка блокируется, текст меняется, через 0.9 с — успех. */
  simulateSending(form, callback) {
    const button = form.querySelector('button[type="submit"]');

    if (!button || button.disabled) {
      return;
    }

    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = 'Отправляем…';
    form.classList.add('order-form--sending');

    window.setTimeout(() => {
      button.disabled = false;
      button.textContent = originalText;
      form.classList.remove('order-form--sending');
      callback();
    }, this.sendingDelay);
  },

  initOrderForm() {
    const form = document.getElementById('order-form');

    if (!form) {
      return;
    }

    this.bindForm(form, () => {
      const orderNumber = `SP-${Math.floor(1000 + Math.random() * 9000)}`;
      const count = Cart.count();
      let summary = `Заявка №${orderNumber} подготовлена. Мы свяжемся с вами в ближайшее время.`;

      if (count > 0) {
        summary = `Заказ №${orderNumber} на сумму ${formatPrice(Cart.total())} (${count} ${plural(count, ['товар', 'товара', 'товаров'])}) подготовлен. Мы свяжемся с вами для подтверждения.`;
        Cart.clear();
        Cart.renderOrderSummary();
      }

      return summary;
    });

    // Варианты товара в select берутся из data.js (если корзина пуста)
    const productSelect = document.getElementById('order-product');
    const topicSelect = document.getElementById('order-topic');

    if (productSelect) {
      products.forEach((product) => {
        const option = document.createElement('option');
        option.value = String(product.id);
        option.textContent = `${product.title} — ${formatPrice(product.price)}`;
        option.disabled = !product.isAvailable;
        productSelect.append(option);
      });
    }

    // Подстановка товара из ?id= (переход со страницы товара), если корзина пуста
    const productId = new URLSearchParams(window.location.search).get('id');

    if (productId && productSelect?.querySelector(`option[value="${productId}"]`)) {
      productSelect.value = productId;

      if (topicSelect) {
        topicSelect.value = 'product';
      }
    }
  },

  initFeedbackForm() {
    const form = document.getElementById('feedback-form');

    if (!form) {
      return;
    }

    this.bindForm(form, () => 'Сообщение отправлено! Мы ответим на указанный e-mail в рабочее время.');
  },
};
