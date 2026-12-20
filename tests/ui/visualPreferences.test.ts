import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import {
  applyColorVision,
  COLOR_VISION_STORAGE_KEY,
  isColorVisionPreference,
  readColorVisionPreference
} from '@/lib/preferences/colorVision';
import {
  applyContrast,
  CONTRAST_STORAGE_KEY,
  isContrastPreference,
  readContrastPreference
} from '@/lib/preferences/contrastPreference';
import {
  DRAG_SENSITIVITY_STORAGE_KEY,
  dragThreshold,
  isDragSensitivity,
  readDragSensitivity
} from '@/lib/preferences/dragSensitivity';

import '@tests/support/domEnvironment';

const root = () => document.documentElement;
const filters = () =>
  [...document.querySelectorAll('filter')].map((filter) => filter.id);

beforeEach(() => {
  localStorage.clear();
  root().style.removeProperty('filter');
  root().removeAttribute('data-contrast');
  document.querySelector('svg')?.remove();
});

describe('colour vision preference', () => {
  test('accepts exactly the four supported modes', () => {
    for (const mode of ['none', 'deuteranopia', 'protanopia', 'tritanopia'])
      assert.equal(isColorVisionPreference(mode), true);
    for (const value of ['', 'Protanopia', 'achromatopsia', null, 1])
      assert.equal(isColorVisionPreference(value), false);
  });

  test('reads a stored JSON or plain mode and falls back to none', () => {
    assert.equal(readColorVisionPreference(), 'none');
    localStorage.setItem(COLOR_VISION_STORAGE_KEY, '"tritanopia"');
    assert.equal(readColorVisionPreference(), 'tritanopia');
    localStorage.setItem(COLOR_VISION_STORAGE_KEY, 'protanopia');
    assert.equal(readColorVisionPreference(), 'protanopia');
    localStorage.setItem(COLOR_VISION_STORAGE_KEY, '"sepia"');
    assert.equal(readColorVisionPreference(), 'none');
  });

  test('builds one hidden filter per mode and points the page at it', () => {
    applyColorVision('protanopia');
    assert.equal(root().style.filter, 'url(#cv-cvd-protanopia)');
    const svg = document.body.firstChild as Element;
    assert.equal(svg.getAttribute('aria-hidden'), 'true');
    assert.equal(svg.querySelector('defs')?.id, 'cv-cvd-defs');
    const matrix = document.querySelector('#cv-cvd-protanopia')
      ?.firstChild as Element | null;
    assert.equal(
      matrix?.getAttribute('values'),
      '0.10889 0.89111 0.00000 0 0.10889 0.89111 0.00000 0 0.00000 0.25238 0.74762 0 0 0 0 1 0'
    );
    applyColorVision('protanopia');
    applyColorVision('deuteranopia');
    assert.deepEqual(filters(), ['cv-cvd-protanopia', 'cv-cvd-deuteranopia']);
    assert.equal(document.querySelectorAll('defs').length, 1);
    assert.equal(root().style.filter, 'url(#cv-cvd-deuteranopia)');
  });

  test('none removes the page filter and keeps the built filters', () => {
    applyColorVision('tritanopia');
    applyColorVision('none');
    assert.equal(root().style.getPropertyValue('filter'), '');
    assert.deepEqual(filters(), ['cv-cvd-tritanopia']);
  });
});

describe('contrast preference', () => {
  test('accepts normal and high only', () => {
    assert.equal(isContrastPreference('normal'), true);
    assert.equal(isContrastPreference('high'), true);
    assert.equal(isContrastPreference('low'), false);
    assert.equal(isContrastPreference(undefined), false);
  });

  test('reads the stored value and falls back to normal', () => {
    assert.equal(readContrastPreference(), 'normal');
    localStorage.setItem(CONTRAST_STORAGE_KEY, '"high"');
    assert.equal(readContrastPreference(), 'high');
    localStorage.setItem(CONTRAST_STORAGE_KEY, '"max"');
    assert.equal(readContrastPreference(), 'normal');
  });

  test('high marks the document and normal clears the mark', () => {
    applyContrast('high');
    assert.equal(root().getAttribute('data-contrast'), 'high');
    applyContrast('normal');
    assert.equal(root().getAttribute('data-contrast'), null);
  });
});

describe('drag sensitivity', () => {
  test('accepts low, medium and high only', () => {
    for (const value of ['low', 'medium', 'high'])
      assert.equal(isDragSensitivity(value), true);
    assert.equal(isDragSensitivity('extreme'), false);
  });

  test('maps each stored level to its mouse and touch threshold', () => {
    assert.equal(readDragSensitivity(), 'medium');
    assert.deepEqual([dragThreshold('mouse'), dragThreshold('touch')], [4, 10]);
    localStorage.setItem(DRAG_SENSITIVITY_STORAGE_KEY, '"low"');
    assert.deepEqual([dragThreshold('mouse'), dragThreshold('pen')], [8, 18]);
    localStorage.setItem(DRAG_SENSITIVITY_STORAGE_KEY, '"high"');
    assert.deepEqual([dragThreshold('mouse'), dragThreshold('touch')], [2, 5]);
    localStorage.setItem(DRAG_SENSITIVITY_STORAGE_KEY, '"fast"');
    assert.equal(readDragSensitivity(), 'medium');
  });
});
