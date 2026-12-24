export const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';

export const EVENT_PROPERTIES = [
  'onblur',
  'onchange',
  'onclick',
  'oncontextmenu',
  'ondblclick',
  'onfocus',
  'onfocusin',
  'onfocusout',
  'oninput',
  'onkeydown',
  'onkeyup',
  'onmousedown',
  'onmouseenter',
  'onmouseleave',
  'onpointercancel',
  'onpointerdown',
  'onpointerenter',
  'onpointerleave',
  'onpointermove',
  'onpointerup',
  'onscroll',
  'onsubmit',
  'ontoggle',
  'onwheel'
];

export type Listener = {
  handle: EventListenerOrEventListenerObject;
  capture: boolean;
};
