import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../../src/components/ui/Button';
import { ConfirmDialog } from '../../src/components/ui/ConfirmDialog';
import { EmptyState } from '../../src/components/feedback/EmptyState';

describe('Phase 02 design system', () => {
  it('renders an accessible primary button and handles clicks', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save product</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save product' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('renders a labelled confirmation dialog', async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete this order?"
        description="This action cannot be undone."
        confirmLabel="Delete order"
        onCancel={() => undefined}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByRole('alertdialog', { name: 'Delete this order?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete order' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('renders a custom empty state', () => {
    render(<EmptyState title="No orders yet" text="Create your first order to begin." />);
    expect(screen.getByText('No orders yet')).toBeInTheDocument();
  });
});
