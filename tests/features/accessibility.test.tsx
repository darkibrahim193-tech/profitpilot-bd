import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Layout } from '../../src/components/layout/Layout';
import { ConfirmDialog } from '../../src/components/ui/ConfirmDialog';

describe('Phase 10 accessibility', () => {
  it('provides skip navigation and labelled main navigation', () => {
    render(
      <MemoryRouter>
        <Layout businessName="Test Shop">
          <p>Page content</p>
        </Layout>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('focuses cancel and closes confirmation with Escape', async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Delete record?"
        description="This cannot be undone."
        confirmLabel="Delete"
        onCancel={onCancel}
        onConfirm={vi.fn()}
      />,
    );
    expect(screen.getByRole('alertdialog', { name: 'Delete record?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
