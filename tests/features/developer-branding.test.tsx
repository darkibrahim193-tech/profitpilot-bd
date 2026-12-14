import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DeveloperCredit, DeveloperProfile } from '../../src/components/branding/DeveloperBranding';

describe('developer branding', () => {
  it('dashboard credit links to the Settings developer profile', () => {
    render(<MemoryRouter><DeveloperCredit /></MemoryRouter>);
    expect(screen.getByAltText('DARK IBRAHIM developer logo')).toBeInTheDocument();
    expect(screen.getByText('DARK IBRAHIM')).toBeInTheDocument();
    expect(screen.getByText(/Bug Bounty Hunter/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open developer profile/i })).toHaveAttribute(
      'href',
      '/settings?section=developer-profile',
    );
  });

  it('profile distinguishes personal Telegram from the channel and labels external links', () => {
    render(<DeveloperProfile />);
    expect(screen.getByRole('link', { name: /GitHub profile/i })).toHaveAttribute(
      'href',
      'https://github.com/darkibrahim193-tech',
    );
    expect(screen.getByRole('link', { name: /Personal website/i })).toHaveAttribute(
      'href',
      'https://darkibrahim193-tech.github.io/',
    );
    expect(screen.getByRole('link', { name: /Facebook profile/i })).toHaveAttribute(
      'href',
      'https://www.facebook.com/profile.php?id=61597188071401',
    );
    expect(screen.getByRole('link', { name: /Telegram @Hunter_1B4H14/i })).toHaveAttribute(
      'href',
      'https://t.me/Hunter_1B4H14',
    );
    expect(screen.getByRole('link', { name: /Telegram channel @Darkhunterhex/i })).toHaveAttribute(
      'href',
      'https://t.me/Darkhunterhex',
    );
    expect(screen.getByText(/External links open outside/i)).toBeInTheDocument();
    expect(screen.getByText('Developer Spotlight')).toBeInTheDocument();
  });
});
