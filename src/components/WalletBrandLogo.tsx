import React from 'react';

export type WalletBrandId = 'metamask' | 'coinbase' | 'trust' | 'rainbow' | 'walletconnect';

interface WalletBrandLogoProps {
  id: WalletBrandId;
  size?: number;
  className?: string;
}

/**
 * Crisp inline vector brand marks for mobile deep-link wallet launchers
 * and WalletConnect so users immediately recognize each official app.
 */
export function WalletBrandLogo({ id, size = 28, className = '' }: WalletBrandLogoProps) {
  switch (id) {
    case 'metamask':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1c1410] ring-1 ring-[#f6851b]/30 ${className}`}
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" width={Math.round(size * 0.78)} height={Math.round(size * 0.78)}>
            <path fill="#E2761B" stroke="#E2761B" strokeWidth="0.4" d="M27.6 3.5L17.4 11l1.9-4.5z" />
            <path fill="#E4761B" stroke="#E4761B" strokeWidth="0.4" d="M4.4 3.5l10.1 7.6-1.8-4.6z" />
            <path fill="#D7C1B3" d="M23.9 21.8l-2.7 4.2 5.8 1.6 1.7-5.7zM3.3 21.9l1.7 5.7 5.8-1.6-2.7-4.2z" />
            <path fill="#E4761B" d="M10.5 14.3l-1.6 2.4 5.7.3-.2-6.2zM21.5 14.3l-4-3.6-.1 6.3 5.7-.3z" />
            <path fill="#F6851B" d="M10.8 26l3.5-1.7-3-2.4zM17.7 24.3l3.5 1.7-.5-4.1z" />
            <path fill="#233447" d="M21.2 26l-3.5-1.7.3 2.3v1zM10.8 26l3.2 1.6v-1l.3-2.3z" />
            <path fill="#CD6116" d="M14.1 20.3l-2.9-.8 2-.9zM17.9 20.3l.9-1.7 2 .9z" />
            <path fill="#E4751F" d="M10.8 26l.5-4.2-3.2.1zM20.7 21.8l.5 4.2 2.7-4.1zM23.1 16.7l-5.7.3.5 3.3.9-1.7 2 .9zM11.2 19.5l2-.9.9 1.7.5-3.3-5.7-.3z" />
            <path fill="#C0AD9E" d="M21.4 27.6l-3.5-1.6.1 1.4 3.4 1.3 4.2-1.1 1.2-1.3-2.6-.7zM10.6 27.6l-2.8-2-2.6.7 1.2 1.3 4.2 1.1 3.4-1.3.1-1.4z" />
            <path fill="#161616" d="M17.7 24.3l-.9-.6h-1.6l-.9.6-.3 2.3 1.2 1h1.6l1.2-1z" />
            <path fill="#763D16" d="M28 11.4l.9-4.1L27.6 3.5l-9.9 7.3 3.8 3.2 5.4 1.6 1.2-1.4-.5-.4.8-.7-.6-.5.8-.6zM3.1 7.3l.9 4.1-.5.4.8.6-.6.5.8.7-.5.4 1.2 1.4 5.4-1.6 3.8-3.2L4.4 3.5z" />
          </svg>
        </span>
      );

    case 'trust':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0b1529] ring-1 ring-[#3375BB]/45 ${className}`}
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" width={Math.round(size * 0.74)} height={Math.round(size * 0.74)}>
            <defs>
              <linearGradient id="ward-trust-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0500FF" />
                <stop offset="100%" stopColor="#00C2FF" />
              </linearGradient>
            </defs>
            <path
              d="M16 3.2c4 3.2 8.2 3.3 9.7 3.3-.2 14.3-2.6 19.3-9.7 22.3-7.1-3-9.5-8-9.7-22.3 1.5 0 5.7-.1 9.7-3.3z"
              fill="url(#ward-trust-grad)"
            />
            <path
              d="M16 6.8c2.9 2.2 6.1 2.4 7.2 2.4-.2 10.6-1.9 14.3-7.2 16.6-5.3-2.3-7-6-7.2-16.6 1.1 0 4.3-.2 7.2-2.4z"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.88"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      );

    case 'coinbase':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#0052FF] ring-1 ring-[#60A5FA]/35 ${className}`}
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" width={Math.round(size * 0.76)} height={Math.round(size * 0.76)}>
            <circle cx="16" cy="16" r="10.5" fill="#FFFFFF" />
            <rect x="12.6" y="12.6" width="6.8" height="6.8" rx="1.6" fill="#0052FF" />
          </svg>
        </span>
      );

    case 'rainbow':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#174299] to-[#001E59] ring-1 ring-[#60A5FA]/35 ${className}`}
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" width={Math.round(size * 0.78)} height={Math.round(size * 0.78)}>
            <path
              d="M6.5 21.5a9.5 9.5 0 0 1 19 0"
              fill="none"
              stroke="#FF494A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M10.1 21.5a5.9 5.9 0 0 1 11.8 0"
              fill="none"
              stroke="#FFD52E"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M13.6 21.5a2.4 2.4 0 0 1 4.8 0"
              fill="none"
              stroke="#00E2FF"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        </span>
      );

    case 'walletconnect':
      return (
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg bg-[#3B99FC] ring-1 ring-[#93C5FD]/40 ${className}`}
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" width={Math.round(size * 0.74)} height={Math.round(size * 0.74)}>
            <path
              fill="#FFFFFF"
              d="M9.6 12.1c3.5-3.5 9.3-3.5 12.8 0l.4.4c.2.2.2.5 0 .6l-1.5 1.4c-.1.1-.2.1-.3 0l-.6-.6c-2.5-2.4-6.4-2.4-8.9 0l-.6.6c-.1.1-.2.1-.3 0L9.1 13.1c-.2-.2-.2-.5 0-.6l.5-.4zm15.8 3l1.3 1.3c.2.2.2.5 0 .6l-5.8 5.7c-.2.2-.5.2-.6 0l-4.1-4c-.1 0-.1 0-.2 0l-4.1 4c-.2.2-.5.2-.6 0l-5.8-5.7c-.2-.2-.2-.5 0-.6l1.3-1.3c.2-.2.5-.2.6 0l4.1 4c.1 0 .1 0 .2 0l4.1-4c.2-.2.5-.2.6 0l4.1 4c.1 0 .1 0 .2 0l4.1-4c.2-.2.5-.2.6 0z"
            />
          </svg>
        </span>
      );
  }
}
