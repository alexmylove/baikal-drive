// Select-only comboboxes. The game still owns every option, value and handler.
// Outside settings (in particular the driving panel), the original control stays native.
const home = document.getElementById('home');
const settings = document.getElementById('settings');
const fields = [];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let opened;

function close() {
  if (!opened) return;
  const {button, list, motion} = opened;
  motion?.cancel();
  list.style.removeProperty('transform-origin');
  opened.motion = null;
  opened = null;
  button.setAttribute('aria-expanded', 'false');
  button.removeAttribute('aria-activedescendant');
  if (list.hidePopover) list.hidePopover();
  list.hidden = true;
}

function sync() {
  for (const {select, button, caption} of fields) {
    if (select.id === 'driveMode') {
      if (!settings.contains(select)) { button.remove(); continue; }
      if (!button.isConnected) select.before(button);
    }
    const value = select.selectedOptions[0]?.label || '';
    if (caption.textContent !== value) caption.textContent = value;
    if (button.disabled !== select.disabled) button.disabled = select.disabled;
  }
}

function position({button, list}) {
  const box = button.getBoundingClientRect();
  const shellTop = document.documentElement.hasAttribute('data-embedded') &&
    !document.documentElement.hasAttribute('data-trip-active')
    ? parseFloat(getComputedStyle(home).getPropertyValue('--shell-top')) || 0 : 0;
  const matte = document.getElementById('approachMatte');
  const crop = matte && !matte.hidden ? parseFloat(getComputedStyle(matte,'::before').height) || 0 : 0;
  const top = Math.max(shellTop, crop);
  const below = innerHeight - crop - box.bottom - 12, above = box.top - top - 12;
  list.style.minWidth = box.width + 'px';
  const up = below < list.scrollHeight && above > below;
  list.style.maxHeight = Math.max(44, up ? above : below) + 'px';
  list.style.left = Math.max(8, Math.min(box.right - list.offsetWidth, innerWidth - list.offsetWidth - 8)) + 'px';
  list.style.top = (up ? box.top - 4 - list.offsetHeight : box.bottom + 4) + 'px';
  return up;
}

function highlight(index) {
  const {list, button} = opened;
  const rows = [...list.children];
  const row = rows[Math.max(0, Math.min(index, rows.length - 1))];
  if (!row) return;
  opened.active = rows.indexOf(row);
  for (const item of rows) item.toggleAttribute('data-active', item === row);
  button.setAttribute('aria-activedescendant', row.id);
  if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop - 4;
  else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
    list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight + 4;
}

function open(field) {
  close();
  sync();
  const {select, button, list} = field;
  const options = [...select.options].filter(o => !o.hidden && !o.disabled);
  if (!options.length || button.disabled) return;
  opened = field;
  button.focus({preventScroll:true});
  list.replaceChildren(...options.map((option, i) => {
    const row = document.createElement('div');
    row.id = list.id + '-' + i;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', option.selected);
    row.textContent = option.label;
    row.onpointermove = event => {
      if (event.pointerType === 'mouse' && opened === field && field.active !== i) highlight(i);
    };
    row.onclick = () => choose(option);
    row.option = option;
    return row;
  }));
  list.hidden = false;
  list.showPopover?.();
  button.setAttribute('aria-expanded','true');
  field.anchorY = button.getBoundingClientRect().top;
  const up = position(field);
  highlight(options.findIndex(o => o.selected));
  // The actual list is already in its final fixed-layout rectangle. Opening
  // changes only paint, so adjacent settings and the native value never jump.
  if (!reducedMotion.matches && list.animate) {
    list.style.transformOrigin = up ? 'center bottom' : 'center top';
    const offset = up ? 5 : -5;
    field.motion = list.animate([
      {opacity:0, transform:`translateY(${offset}px) scaleY(.96)`},
      {opacity:1, transform:'translateY(0) scaleY(1)'}
    ], {duration:180, easing:'cubic-bezier(.2,.8,.2,1)', fill:'none'});
  }
}

function choose(option) {
  if (!opened || !option) return;
  const {select, button} = opened;
  close();
  button.focus({preventScroll:true});
  if (select.selectedIndex === option.index) return;
  select.selectedIndex = option.index;
  for (const type of ['input', 'change']) select.dispatchEvent(new Event(type, {bubbles:true}));
  sync();
}

function keys(event, field) {
  const {key} = event;
  if (event.ctrlKey || event.metaKey) return;
  const showing = opened === field;
  if (key === 'Tab') { close(); return; }
  if (key === 'Escape' && !showing) return;
  if (!['Escape','ArrowDown','ArrowUp','Home','End','Enter',' '].includes(key)) {
    if (event.code !== 'KeyF') event.stopPropagation();
    return;
  }
  event.stopPropagation();
  event.preventDefault();
  if (key === 'Escape') return close();
  if (key === 'Enter' || key === ' ') {
    if (!event.repeat) showing ? choose(field.list.children[field.active]?.option) : open(field);
    return;
  }
  if (!showing) open(field);
  if (!opened) return;
  if (key === 'Home') highlight(0);
  else if (key === 'End') highlight(field.list.children.length - 1);
  else if (showing) highlight(field.active + (key === 'ArrowDown' ? 1 : -1));
}

const observer = new MutationObserver(sync);
for (const select of document.querySelectorAll('#home select, #settings select')) {
  const button = document.createElement('button');
  const caption = document.createElement('span');
  const list = document.createElement('div');
  const field = {select, button, caption, list};
  const label = select.getAttribute('aria-label') || select.labels[0].firstChild.textContent.trim();
  list.id = select.id + '-list';
  list.className = 'lake-list';
  list.hidden = true;
  if (list.showPopover) list.popover = 'manual';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', label);
  list.onmousedown = e => e.preventDefault();
  button.id = select.id + '-glass';
  button.className = 'lake-select';
  button.type = 'button';
  button.title = select.title;
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-controls', list.id);
  button.setAttribute('aria-expanded', 'false');
  button.append(caption);
  button.onclick = () => opened === field ? close() : open(field);
  button.onkeydown = event => keys(event, field);
  select.before(button);
  select.classList.add('lake-source');
  (select.closest('#modal') || home).append(list);
  fields.push(field);
  observer.observe(select, {attributes:true, attributeFilter:['disabled','selected'], subtree:true});
}
// The original handlers also write related fields directly (season, rate, power).
for (const root of [home, settings]) {
  root.addEventListener('change', sync);
  root.addEventListener('click', sync);
}
new MutationObserver(() => { close(); sync(); }).observe(document.body, {attributes:true, attributeFilter:['data-state']});
document.addEventListener('DOMContentLoaded', sync, {once:true});
document.addEventListener('pointerdown', e => {
  if (opened && !opened.list.contains(e.target) && !opened.button.contains(e.target)) close();
}, true);
document.addEventListener('focusin', e => {
  if (opened && e.target !== opened.button && !opened.list.contains(e.target)) close();
});
document.addEventListener('scroll', e => {
  if (opened && e.target !== opened.list && opened.button.getBoundingClientRect().top !== opened.anchorY) close();
}, true);
window.addEventListener('resize', close);
window.addEventListener('blur', close);
reducedMotion.addEventListener?.('change', () => {
  if (reducedMotion.matches && opened?.motion) {
    opened.motion.cancel();
    opened.motion = null;
    opened.list.style.removeProperty('transform-origin');
  }
});
sync();


