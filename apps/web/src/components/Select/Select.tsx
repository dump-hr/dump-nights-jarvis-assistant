import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import styles from './Select.module.scss';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export const toSelectOptions = <T extends string>(
  labels: Record<T, string>,
): SelectOption<T>[] =>
  (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
}

export const Select = <T extends string>({
  label,
  value,
  options,
  onChange,
}: SelectProps<T>) => {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const labelId = useId();
  const listId = useId();

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex];

  const openList = () => {
    setHighlighted(Math.max(selectedIndex, 0));
    setOpen(true);
  };

  const choose = (index: number) => {
    onChange(options[index].value);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;

    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };

    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  useEffect(() => {
    const element = list.current;
    const item = element?.children[highlighted] as HTMLElement | undefined;
    if (!open || !element || !item) return;

    if (item.offsetTop < element.scrollTop) {
      element.scrollTop = item.offsetTop;
    } else if (
      item.offsetTop + item.offsetHeight >
      element.scrollTop + element.clientHeight
    ) {
      element.scrollTop =
        item.offsetTop + item.offsetHeight - element.clientHeight;
    }
  }, [open, highlighted]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openList();
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setHighlighted(
        (index) => (index + step + options.length) % options.length,
      );
      return;
    }

    if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault();
      choose(highlighted);
    }
  };

  return (
    <div className={styles.field} ref={root}>
      <span className={styles.label} id={labelId}>
        {label}
      </span>

      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.open : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
      >
        <span className={styles.value}>{selected?.label}</span>
        <ChevronDown size={18} className={styles.chevron} />
      </button>

      {open && (
        <ul
          className={styles.list}
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          ref={list}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              className={`${styles.option} ${index === highlighted ? styles.highlighted : ''}`}
              onMouseEnter={() => setHighlighted(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={16} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
