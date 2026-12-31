import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { DEFAULT_ANALYSIS_SETTINGS as POPEYE_DEFAULTS } from 'problemist/popeye';
import { createElement as h } from 'react';

import type { AnalysisSettings } from '@/lib/engines/stockfish/settings';
import { PopeyeSettingsForm } from '@/modules/analysis/components/PopeyeSettingsForm';
import { StockfishSettingsForm } from '@/modules/analysis/components/StockfishSettingsForm';
import { BoardAppearanceProvider } from '@/modules/appearance/BoardAppearanceProvider';
import { ExportProgress } from '@/modules/export/ExportProgress';
import type { ExportConfig } from '@/modules/export/render/canvasExporter';
import { FairySymbolPalette } from '@/modules/fairy/SymbolPalette/FairySymbolPalette';

import { render, screen, user } from '@tests/support/domEnvironment';
import { restoreStubs, stubGlobal, stubProperty } from '@tests/support/globals';

import './componentSetup';

describe('ExportProgress', () => {
  const config: ExportConfig = {
    boardSize: 4,
    showCoords: true,
    exportQuality: 1,
    fen: '8/8/8/8/8/8/4k3/4K2R w K - 0 1',
    lightSquare: '#f0d9b5',
    darkSquare: '#b58863',
    pieceImages: {},
    flipped: false
  };

  function details() {
    return screen.getByRole('dialog').textContent.replaceAll(/\s+/g, ' ');
  }

  test('renders nothing while no export runs', () => {
    render(
      h(ExportProgress, {
        isExporting: false,
        progress: 40,
        currentFormat: 'png',
        config
      })
    );
    assert.equal(screen.queryByRole('dialog'), null);
  });

  test('shows the format, resolution and the measured file size', () => {
    render(
      h(ExportProgress, {
        isExporting: true,
        progress: 0,
        currentFormat: 'jpeg',
        config,
        actualBytes: 2048
      })
    );
    const text = details();
    assert.match(text, /Exporting JPEG/);
    assert.match(text, /Creating image\.\.\./);
    assert.match(text, /Resolution: 500 × 500File size: 2 KB0% complete/);
    assert.doesNotMatch(text, /Large export/);
  });

  test('names the format and guesses the size before it is known', () => {
    const show = (props: object) => {
      const view = render(
        h(ExportProgress, {
          isExporting: true,
          progress: 0,
          currentFormat: 'jpeg',
          config,
          ...props
        })
      );
      const text = details();
      view.unmount();
      return text;
    };
    const estimate = (text: string) =>
      /File size estimate: ~([\d.]+ (?:KB|MB))/.exec(text)?.[1];
    const jpeg = estimate(show({}));
    const png = estimate(show({ currentFormat: 'png' }));
    assert.equal(typeof jpeg, 'string');
    assert.notEqual(jpeg, png);
    assert.equal(estimate(show({ currentFormat: null })), png);
    assert.equal(estimate(show({ currentFormat: 'other' })), png);
    assert.equal(estimate(show({ actualBytes: null })), jpeg);
    assert.match(show({ actualBytes: 0 }), /File size: 0/);
  });

  test('the bar eases towards the reported progress', async () => {
    render(
      h(ExportProgress, {
        isExporting: true,
        progress: 30,
        currentFormat: null,
        config: null,
        statusText: 'Drawing pieces'
      })
    );
    const bar = screen.getByRole('progressbar');
    assert.equal(bar.getAttribute('aria-valuenow'), '0');
    await new Promise((resolve) => setTimeout(resolve, 600));
    assert.equal(bar.getAttribute('aria-valuenow'), '30');
    assert.match(details(), /Exporting PNG.*Drawing pieces.*30% complete/);
    assert.doesNotMatch(details(), /Resolution/);
  });

  test('pause, resume and cancel reach their handlers', () => {
    const calls: string[] = [];
    const props = {
      isExporting: true,
      progress: 10,
      currentFormat: 'png',
      config,
      onPause: () => calls.push('pause'),
      onResume: () => calls.push('resume'),
      onCancel: () => calls.push('cancel')
    };
    const view = render(h(ExportProgress, props));
    user.click(screen.getByRole('button', { name: 'Pause export' }));
    view.rerender(h(ExportProgress, { ...props, isPaused: true }));
    assert.match(details(), /Paused/);
    user.click(screen.getByRole('button', { name: 'Resume export' }));
    user.click(screen.getByRole('button', { name: 'Cancel export' }));
    assert.deepEqual(calls, ['pause', 'resume', 'cancel']);
  });
});

describe('StockfishSettingsForm', () => {
  const settings: AnalysisSettings = {
    model: '19',
    seconds: 10,
    memoryMb: 32,
    threads: 3,
    lines: 2
  };

  function form() {
    const calls: Array<[string, unknown]> = [];
    render(
      h(StockfishSettingsForm, {
        settings,
        onChange: (key, value) => void calls.push([key, value])
      })
    );
    return calls;
  }

  test('sliders report the chosen time, hash and lines', () => {
    const calls = form();
    const time = screen.getByRole('slider', { name: /^Time/ });
    assert.equal(time.getAttribute('aria-valuetext'), '10 seconds');
    user.type(time, '3');
    user.type(screen.getByRole('slider', { name: /^Hash/ }), '4');
    user.type(screen.getByRole('slider', { name: /^Lines/ }), '3');
    user.click(screen.getByRole('combobox', { name: 'Engine' }));
    user.click(
      screen.getByRole('option', { name: 'Stockfish 18 Lite · 7.3 MB' })
    );
    assert.deepEqual(calls, [
      ['seconds', 60],
      ['memoryMb', 256],
      ['lines', 3],
      ['model', '18']
    ]);
  });

  test('threads stay at one and explain why on a page without isolation', () => {
    form();
    const threads = screen.getByRole('slider', { name: /^Threads/ });
    assert.equal(threads.disabled, true);
    assert.equal(threads.value, '1');
    assert.equal(threads.getAttribute('max'), '2');
    assert.match(
      threads.closest('label')!.getAttribute('title')!,
      /^Multi-threading needs a cross-origin isolated page\./
    );
  });

  test('threads follow the device cores on an isolated page', (context) => {
    stubGlobal('crossOriginIsolated', true);
    stubProperty(navigator, 'hardwareConcurrency', 12);
    context.after(restoreStubs);
    const calls = form();
    const threads = screen.getByRole('slider', { name: /^Threads/ });
    assert.equal(threads.disabled, false);
    assert.equal(threads.value, '3');
    const range = (name: RegExp) =>
      ['min', 'max'].map((limit) =>
        screen.getByRole('slider', { name }).getAttribute(limit)
      );
    assert.deepEqual(range(/^Threads/), ['1', '8']);
    assert.deepEqual(range(/^Lines/), ['1', '3']);
    assert.equal(threads.closest('label')!.getAttribute('title'), null);
    user.type(threads, '6');
    assert.deepEqual(calls, [['threads', 6]]);
  });
});

describe('PopeyeSettingsForm', () => {
  test('reports time, memory, solutions and variations', () => {
    const calls: Array<[string, unknown]> = [];
    render(
      h(PopeyeSettingsForm, {
        settings: POPEYE_DEFAULTS,
        onChange: (key, value) => void calls.push([key, value])
      })
    );
    assert.equal(
      screen
        .getByRole('slider', { name: /^Time/ })
        .getAttribute('aria-valuetext'),
      '30 seconds'
    );
    const visible = screen.getByRole('slider', { name: /^Visible solutions/ });
    assert.deepEqual(
      [
        visible.getAttribute('min'),
        visible.getAttribute('max'),
        (visible as unknown as HTMLInputElement).value
      ],
      ['1', '5', '3']
    );
    user.type(visible, '5');
    user.type(screen.getByRole('slider', { name: /^Time/ }), '0');
    user.type(screen.getByRole('slider', { name: /^Hash/ }), '3');
    user.click(
      screen.getByRole('checkbox', { name: 'Show defensive variations' })
    );
    assert.deepEqual(calls, [
      ['solutions', 5],
      ['seconds', 5],
      ['memoryMb', 128],
      ['variations', false]
    ]);
    assert.equal(
      screen.getByRole('link', { name: 'Popeye manual' }).getAttribute('rel'),
      'noopener noreferrer'
    );
  });
});

describe('FairySymbolPalette rotation', () => {
  function palette(selectedPiece: string) {
    localStorage.clear();
    const picks: string[] = [];
    render(
      h(
        BoardAppearanceProvider,
        null,
        h(FairySymbolPalette, {
          pieceStyle: 'cburnett',
          selectedPiece,
          onSelect: (piece: string) => void picks.push(piece),
          onKeyboardPick: () => {}
        })
      )
    );
    return { picks, angle: () => screen.getByLabelText('Rotation in degrees') };
  }

  test('steps, typed angles and snapped drafts restyle the selected symbol', () => {
    const { picks, angle } = palette('wN270');
    assert.equal(
      screen.getByRole('button', { name: 'Decrease rotation' }).disabled,
      true
    );
    user.click(screen.getByRole('button', { name: 'Increase rotation' }));
    assert.equal(angle().value, '90');
    user.type(angle(), '180');
    user.type(angle(), '100');
    assert.equal(angle().value, '100');
    user.keyDown(angle(), 'Enter');
    angle().focus();
    angle().blur();
    assert.deepEqual(picks, ['wN90', 'wN180', 'wN90']);
    assert.equal(angle().value, '90');
  });
});
