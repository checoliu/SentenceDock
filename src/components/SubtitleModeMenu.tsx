import './subtitle-mode.css';
import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {Icon} from './Icon';

const options = [
  {value: 'segments', label: '智能分段'},
  {value: 'continuous', label: '连续阅读'},
] as const;
export type SubtitleReadingMode = typeof options[number]['value'];

export function SubtitleModeMenu({value, onChange}: {
  value: SubtitleReadingMode;
  onChange: (value: SubtitleReadingMode) => void;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [above, setAbove] = useState(false);
  const selected = value === 'continuous' ? 1 : 0;

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  function show() {
    const bounds = button.current?.getBoundingClientRect();
    setAbove(!!bounds && window.innerHeight - bounds.bottom < 104 && bounds.top > 104);
    setActive(selected);
    setOpen(true);
  }

  function choose(index: number) {
    onChange(options[index].value);
    setOpen(false);
    button.current?.focus({preventScroll: true});
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if(open)setActive((active+(event.key==='ArrowDown'?1:-1)+options.length)%options.length);
      else show();
    } else if (open && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      choose(active);
    }
  }

  return <div className="subtitle-mode" ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <span className="subtitle-mode-label" id={id + '-label'}>阅读模式</span>
    <button ref={button} type="button" role="combobox" id={id} aria-label="字幕阅读模式"
      aria-describedby={id + '-value'} aria-haspopup="listbox" aria-expanded={open} aria-controls={id + '-list'}
      aria-activedescendant={open ? id + '-' + active : undefined}
      onKeyDown={handleKey} onClick={() => open ? setOpen(false) : show()}>
      <span id={id + '-value'}>{options[selected].label}</span><Icon name="down" size={16}/>
    </button>
    <div id={id + '-list'} role="listbox" aria-labelledby={id + '-label'} className="subtitle-mode-options" data-above={above} hidden={!open}>
      {options.map((option, index) => <div key={option.value} id={id + '-' + index} role="option"
        aria-selected={value === option.value} data-active={active === index}
        onPointerMove={() => setActive(index)}
        onMouseDown={event=>event.preventDefault()}
        onClick={() => choose(index)}>
        <span className="subtitle-mode-check">{value === option.value && <Icon name="check" size={16}/>}</span>
        {option.label}
      </div>)}
    </div>
  </div>;
}
