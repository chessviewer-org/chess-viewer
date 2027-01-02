(function () {
  const BUTTONS = 'button, [role="button"], [role="tab"], [role="gridcell"]';
  const FIELDS = 'input, textarea, select';
  const FIELD_KEYS = new Set(['Enter', 'Escape']);
  const SETTLE_MS = 50;
  const ARTWORK_ATTEMPTS = 40;
  const root = document.documentElement;
  const queue = [];
  let drag = null;
  let keyWasHandled = false;
  let typedAt = null;

  const nameOf = (element) =>
    element.getAttribute('aria-label') ?? element.textContent;

  const describe = (element) => ({ element, name: nameOf(element) });

  const findUnchanged = ({ element, name }) =>
    element.isConnected && nameOf(element) === name ? element : null;

  function onClick(event) {
    const button = event.target.closest(BUTTONS);
    if (button) queue.push({ replay: click, target: describe(button), event });
  }

  function click({ target, event }) {
    if (keyWasHandled && event.detail === 0) return;
    findUnchanged(target)?.dispatchEvent(new MouseEvent('click', event));
  }

  function onKey(event) {
    const { target, key } = event;
    if (target.matches(FIELDS) && !FIELD_KEYS.has(key)) return;
    queue.push({ replay: press, element: target, event });
  }

  function keyTarget(element) {
    if (element === typedAt) return document.activeElement ?? document.body;
    typedAt = element;
    element.focus({ preventScroll: true });
    return element;
  }

  function press({ element, event }) {
    const ignored = keyTarget(element).dispatchEvent(
      new KeyboardEvent(event.type, event)
    );
    if (event.type === 'keydown') keyWasHandled = !ignored;
  }

  function onInput(event) {
    const { target, inputType } = event;
    if (!target.matches(FIELDS)) return;
    const last = queue.at(-1);
    if (last?.replay === fill && last.element === target) queue.pop();
    queue.push({
      replay: fill,
      element: target,
      value: target.value,
      checked: target.checked,
      caret: target.selectionStart ?? null,
      isLineBreak: inputType === 'insertLineBreak'
    });
  }

  function fill({ element: field, value, checked, caret, isLineBreak }) {
    if (isLineBreak && keyWasHandled) return;
    if (field.type === 'checkbox' || field.type === 'radio') {
      if (field.checked !== checked) field.click();
      return;
    }
    field.focus({ preventScroll: true });
    field.value = value;
    if (caret !== null) field.setSelectionRange(caret, caret);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function onLeave({ target }) {
    const last = queue.at(-1);
    if (last?.replay === fill && last.element === target)
      queue.push({ replay: leave, element: target });
  }

  function leave({ element }) {
    element.blur();
    typedAt = null;
  }

  function pointAt(event) {
    const square = event.target.closest?.(BUTTONS);
    const point = { event, x: event.clientX, y: event.clientY };
    if (!square) return point;
    const { left, top, width, height } = square.getBoundingClientRect();
    return {
      event,
      target: describe(square),
      x: (event.clientX - left) / width,
      y: (event.clientY - top) / height
    };
  }

  function onPointerDown(event) {
    drag = null;
    if (event.pointerType !== 'mouse' || !event.target.closest(BUTTONS)) return;
    const from = pointAt(event);
    drag = {
      replay: dragAgain,
      target: from.target,
      hasArtwork: from.target.element.querySelector('img') !== null,
      attempts: ARTWORK_ATTEMPTS,
      from,
      to: from,
      isReleased: false
    };
  }

  function onPointerMove(event) {
    if (drag) drag.to = pointAt(event);
  }

  function onPointerUp(event) {
    if (!drag) return;
    drag.to = pointAt(event);
    drag.isReleased = true;
    const { from, to } = drag;
    if (event.button === 2 || to.target?.element !== from.target.element)
      queue.push(drag);
    drag = null;
  }

  function pointerEvent(type, { event, target, x, y }) {
    const square = target && findUnchanged(target);
    if (target && !square) return null;
    const box = square?.getBoundingClientRect();
    return new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      isPrimary: event.isPrimary,
      button: event.button,
      buttons: event.buttons,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      modifierAltGraph: event.getModifierState('AltGraph'),
      clientX: box ? box.left + x * box.width : x,
      clientY: box ? box.top + y * box.height : y
    });
  }

  function dragAgain(gesture) {
    const { target, from, to, hasArtwork, isReleased } = gesture;
    const square = findUnchanged(target);
    if (!square) return;
    const artwork = square.querySelector('img');
    if (hasArtwork && !artwork && gesture.attempts-- > 0) {
      queue.unshift(gesture);
      return;
    }
    const down = pointerEvent('pointerdown', from);
    const move = pointerEvent('pointermove', {
      ...to,
      event: isReleased ? from.event : to.event
    });
    if (!down || !move) return;
    const handle = artwork ?? square;
    handle.dispatchEvent(down);
    handle.dispatchEvent(move);
    if (isReleased) handle.dispatchEvent(pointerEvent('pointerup', to));
  }

  function onContextMenu(event) {
    if (event.target.closest('[role="grid"]')) event.preventDefault();
  }

  const listeners = {
    click: onClick,
    keydown: onKey,
    keyup: onKey,
    input: onInput,
    focusout: onLeave,
    pointerdown: onPointerDown,
    pointermove: onPointerMove,
    pointerup: onPointerUp,
    contextmenu: onContextMenu,
    submit: (event) => event.preventDefault()
  };

  function listen(event) {
    if (event.isTrusted && event.target instanceof Element)
      listeners[event.type](event);
  }

  function replayNext() {
    const action = queue.shift();
    if (!action) return;
    action.replay(action);
    setTimeout(replayNext, SETTLE_MS);
  }

  for (const type of Object.keys(listeners))
    document.addEventListener(type, listen, true);
  const observer = new MutationObserver(() => {
    if (!root.classList.contains('app-ready')) return;
    observer.disconnect();
    for (const type of Object.keys(listeners))
      document.removeEventListener(type, listen, true);
    if (drag) queue.push(drag);
    replayNext();
  });
  observer.observe(root, { attributeFilter: ['class'] });
})();
