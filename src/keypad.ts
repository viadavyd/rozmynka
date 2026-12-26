import { createButton } from './dom';

/** Найдовша відповідь у рахунку: 999 + 999 = 1998. */
const MAX_DIGITS = 4;

/** Поле відповіді з власною цифровою клавіатурою, щоб системна не закривала задачку. */
export function createKeypad(submit: (value: number) => void): DocumentFragment {
  let value = '';

  const display = document.createElement('output');
  display.className = 'answer';
  display.setAttribute('aria-label', 'Твоя відповідь');

  const setValue = (next: string): void => {
    value = next;
    display.textContent = value;
    confirm.disabled = value === '';
  };

  const digitKey = (digit: string): HTMLButtonElement =>
    createButton(digit, 'key', () => {
      const base = value === '0' ? '' : value;
      if (base.length < MAX_DIGITS) setValue(base + digit);
    });

  const erase = createButton('⌫', 'key', () => setValue(value.slice(0, -1)));
  erase.setAttribute('aria-label', 'Стерти');

  const confirm = createButton('OK', 'key key-confirm', () => submit(Number(value)));
  confirm.setAttribute('aria-label', 'Підтвердити');

  const keys = document.createElement('div');
  keys.className = 'keypad';
  keys.append(...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(digitKey), erase, digitKey('0'), confirm);

  setValue('');

  const fragment = document.createDocumentFragment();
  fragment.append(display, keys);
  return fragment;
}
