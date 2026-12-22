import { TokenId } from '../../shared/types';

interface Props {
  token: TokenId;
  color: string;
  size?: number;
  className?: string;
}

export function TokenIcon({ token, color, size = 24, className = '' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-label={token}
    >
      <circle cx="16" cy="16" r="14.5" fill={color} stroke="#FFF8EB" strokeWidth="2" />
      {token === 'hamsi' && (
        <g stroke="#FFF8EB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 16c3-4.5 9-5 13.5-1L25 12v8l-3.5-3C17 21 11 20.5 8 16Z" fill="#FFF8EB" fillOpacity="0.22" />
          <circle cx="12.2" cy="15.2" r="1" fill="#FFF8EB" stroke="none" />
          <path d="M16.5 14v4" />
        </g>
      )}
      {token === 'cay' && (
        <g stroke="#FFF8EB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 10h10l-1.3 4.8L21 22H11l1.3-7.2L11 10Z" fill="#FFF8EB" fillOpacity="0.28" />
          <path d="M9.5 23.5h13" />
          <path d="M14.5 7.5c-.5-1 .5-1.5 0-2.5" opacity="0.85" />
          <path d="M17.5 7.5c-.5-1 .5-1.5 0-2.5" opacity="0.85" />
        </g>
      )}
      {token === 'kemence' && (
        <g stroke="#FFF8EB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 7v18" />
          <path d="M13 13h6l-1.2 10h-3.6L13 13Z" fill="#FFF8EB" fillOpacity="0.26" />
          <path d="M13.5 9h5" />
          <path d="M9.5 19.5 22.5 11.5" strokeWidth="1.3" opacity="0.9" />
        </g>
      )}
      {token === 'findik' && (
        <g stroke="#FFF8EB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 9c4.5 0 7 4 6.2 8.5-.6 3.6-3.3 5.5-6.2 5.5s-5.6-1.9-6.2-5.5C9 13 11.5 9 16 9Z" fill="#FFF8EB" fillOpacity="0.25" />
          <path d="M10.5 14c3.2 2 7.8 2 11 0" />
          <path d="M16 9V6.5" />
        </g>
      )}
      {token === 'taka' && (
        <g stroke="#FFF8EB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 18.5h18l-2.8 4.2H9.8L7 18.5Z" fill="#FFF8EB" fillOpacity="0.28" />
          <path d="M15.5 18.5V8.5l5.5 6.8h-5.5" fill="#FFF8EB" fillOpacity="0.2" />
          <path d="M9 24.5c2-1 4 1 6 0s4 1 6 0" strokeWidth="1.2" opacity="0.85" />
        </g>
      )}
      {token === 'serender' && (
        <g stroke="#FFF8EB" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7.5 13.5 16 8l8.5 5.5H7.5Z" fill="#FFF8EB" fillOpacity="0.3" />
          <rect x="10" y="13.5" width="12" height="6.5" fill="#FFF8EB" fillOpacity="0.2" />
          <path d="M12 20v4M20 20v4M10.8 21.6h2.4M18.8 21.6h2.4" />
        </g>
      )}
    </svg>
  );
}
