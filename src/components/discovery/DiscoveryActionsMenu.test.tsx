import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { installDragRegionStandIn } from '../../test/dragRegionStandIn';
import { DiscoveryActionsMenu } from './DiscoveryActionsMenu';

describe('DiscoveryActionsMenu', () => {
  let removeStandIn: () => void;
  beforeEach(() => {
    removeStandIn = installDragRegionStandIn();
  });
  afterEach(() => removeStandIn());

  it('closes on a press on a window drag region', async () => {
    render(
      <>
        <div data-tauri-drag-region data-testid="drag-region" />
        <DiscoveryActionsMenu actions={[{ key: 'rename', label: 'Rename' }]} />
      </>,
    );
    await userEvent.click(screen.getByTestId('discovery-actions-trigger'));
    expect(screen.getByTestId('discovery-actions-menu')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('drag-region'));

    expect(screen.queryByTestId('discovery-actions-menu')).toBeNull();
  });
});
