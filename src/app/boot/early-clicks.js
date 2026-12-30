(function () {
  const CONTROLS = 'button, [role="button"], [role="tab"], [role="gridcell"]';
  const root = document.documentElement;
  const clicks = [];

  function nameOf(control) {
    return control.getAttribute('aria-label') ?? control.textContent;
  }

  function remember(event) {
    const control = event.target.closest(CONTROLS);
    if (event.isTrusted && control)
      clicks.push({ event, control, name: nameOf(control) });
  }

  function isShown(control) {
    return control.getClientRects().length > 0;
  }

  function currentControl({ control, name }) {
    if (control.isConnected) return nameOf(control) === name ? control : null;
    const same = Array.from(document.querySelectorAll(CONTROLS)).filter(
      (candidate) => nameOf(candidate) === name && isShown(candidate)
    );
    return same.length === 1 ? same[0] : null;
  }

  function replayNext() {
    const click = clicks.shift();
    if (!click) return;
    currentControl(click)?.dispatchEvent(new MouseEvent('click', click.event));
    setTimeout(replayNext, 50);
  }

  document.addEventListener('click', remember, true);
  const observer = new MutationObserver(() => {
    if (!root.classList.contains('app-ready')) return;
    observer.disconnect();
    document.removeEventListener('click', remember, true);
    replayNext();
  });
  observer.observe(root, { attributeFilter: ['class'] });
})();
