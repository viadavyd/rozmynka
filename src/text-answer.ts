import { createButton } from './dom';

export interface TextAnswer {
  readonly form: HTMLFormElement;
  /** Готує поле до нової задачки. Викликати, коли form уже на сторінці: поле отримує фокус. */
  reset(lang: string): void;
}

/**
 * Поле для відповіді з клавіатури телефона.
 * Екран має зберігати його між задачками, бо інакше клавіатура щоразу ховалася б.
 */
export function createTextAnswer(submit: (answer: string) => void): TextAnswer {
  let submitted: string | undefined;

  const input = document.createElement('input');
  input.type = 'text';
  input.autocomplete = 'off';
  input.autocapitalize = 'off';
  input.spellcheck = false;
  input.enterKeyHint = 'go';
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('aria-label', 'Твоя відповідь');

  const confirm = createButton('OK', 'key-confirm', () => undefined);
  confirm.type = 'submit';
  confirm.setAttribute('aria-label', 'Підтвердити');

  const form = document.createElement('form');
  form.className = 'text-answer';
  form.append(input, confirm);

  const updateConfirm = (): void => {
    confirm.disabled = input.value.trim() === '';
  };

  input.addEventListener('input', () => {
    // Після відповіді поле лише показує введене. readOnly сховав би клавіатуру.
    if (submitted !== undefined) input.value = submitted;
    updateConfirm();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (submitted !== undefined || input.value.trim() === '') return;
    submitted = input.value;
    submit(submitted);
  });

  return {
    form,
    reset(lang) {
      submitted = undefined;
      input.lang = lang;
      input.value = '';
      updateConfirm();
      input.focus({ preventScroll: true });
    },
  };
}
