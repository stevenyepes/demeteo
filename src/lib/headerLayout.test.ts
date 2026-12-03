import { describe, expect, it } from 'vitest';

import {
  HEADER_ICONS_BELOW_PX,
  HEADER_LABELS_AT_PX,
  HEADER_WINDOW_CONTROLS_PX,
  nextHeaderDensity,
} from './headerLayout';

const bandMidpoint = (HEADER_ICONS_BELOW_PX + HEADER_LABELS_AT_PX) / 2;

/** `src-tauri/tauri.conf.json`'s default window width. */
const DEFAULT_WINDOW_PX = 1440;

describe('nextHeaderDensity', () => {
  it('leaves the icons threshold strictly below the labels threshold', () => {
    expect(HEADER_ICONS_BELOW_PX).toBeLessThan(HEADER_LABELS_AT_PX);
  });

  // The header showed all four labels at every reachable width before this
  // ladder existed, so a threshold pair that puts the app's own default window
  // on the icons side is a regression, not a tier.
  it('labels the nav at the default window width, from either state', () => {
    expect(nextHeaderDensity(DEFAULT_WINDOW_PX, 'icons')).toBe('labels');
    expect(nextHeaderDensity(DEFAULT_WINDOW_PX, 'labels')).toBe('labels');
  });

  // The band holds `labels` across a resize drag, so its lower edge is the
  // narrowest width the labelled cluster is ever asked to fit at. Measured in
  // WebKitGTK, it fits from 1382px up.
  it('keeps the whole band above the measured 1382px fit point', () => {
    expect(HEADER_ICONS_BELOW_PX).toBeGreaterThan(1382);
  });

  it('shows labels at or above the labels threshold, from either state', () => {
    expect(nextHeaderDensity(HEADER_LABELS_AT_PX, 'icons')).toBe('labels');
    expect(nextHeaderDensity(HEADER_LABELS_AT_PX, 'labels')).toBe('labels');
    expect(nextHeaderDensity(2560, 'icons')).toBe('labels');
  });

  it('drops to icons strictly below the icons threshold, from either state', () => {
    expect(nextHeaderDensity(HEADER_ICONS_BELOW_PX - 1, 'labels')).toBe('icons');
    expect(nextHeaderDensity(HEADER_ICONS_BELOW_PX - 1, 'icons')).toBe('icons');
    expect(nextHeaderDensity(1024, 'labels')).toBe('icons');
  });

  it('keeps the incoming density anywhere inside the band', () => {
    expect(nextHeaderDensity(bandMidpoint, 'labels')).toBe('labels');
    expect(nextHeaderDensity(bandMidpoint, 'icons')).toBe('icons');
    expect(nextHeaderDensity(HEADER_ICONS_BELOW_PX, 'labels')).toBe('labels');
    expect(nextHeaderDensity(HEADER_LABELS_AT_PX - 1, 'icons')).toBe('icons');
  });

  it('keeps the incoming density for an unlaid-out element', () => {
    expect(nextHeaderDensity(0, 'labels')).toBe('labels');
    expect(nextHeaderDensity(0, 'icons')).toBe('icons');
    expect(nextHeaderDensity(-1, 'labels')).toBe('labels');
  });

  // The measured default-window numbers must not move for decorations-on.
  it('is unchanged when the window controls are absent', () => {
    expect(nextHeaderDensity(DEFAULT_WINDOW_PX, 'icons', false)).toBe('labels');
    expect(nextHeaderDensity(HEADER_ICONS_BELOW_PX - 1, 'labels', false)).toBe('icons');
  });

  describe('with the window controls in the cluster', () => {
    // Labelled cluster 485 + controls, against a side track of `0.38·W − 40`.
    const fitPoint = (485 + HEADER_WINDOW_CONTROLS_PX + 40) / 0.38;
    // The band, shifted right by ceil(controls / 0.38).
    const iconsBelow = HEADER_ICONS_BELOW_PX + 358;
    const labelsAt = HEADER_LABELS_AT_PX + 358;

    it('keeps the shifted band above the shifted fit point', () => {
      expect(iconsBelow).toBeGreaterThan(fitPoint);
    });

    it('no longer labels the default window, which cannot fit them', () => {
      expect(DEFAULT_WINDOW_PX).toBeLessThan(fitPoint);
      expect(nextHeaderDensity(DEFAULT_WINDOW_PX, 'labels', true)).toBe('icons');
    });

    it('labels at the shifted threshold and above, from either state', () => {
      expect(nextHeaderDensity(labelsAt, 'icons', true)).toBe('labels');
      expect(nextHeaderDensity(2560, 'icons', true)).toBe('labels');
    });

    it('drops to icons below the shifted icons threshold, from either state', () => {
      expect(nextHeaderDensity(iconsBelow - 1, 'labels', true)).toBe('icons');
      expect(nextHeaderDensity(iconsBelow - 1, 'icons', true)).toBe('icons');
    });

    it('keeps the incoming density inside the shifted band', () => {
      expect(nextHeaderDensity(iconsBelow, 'labels', true)).toBe('labels');
      expect(nextHeaderDensity(iconsBelow, 'icons', true)).toBe('icons');
      expect(nextHeaderDensity(labelsAt - 1, 'icons', true)).toBe('icons');
    });
  });
});
