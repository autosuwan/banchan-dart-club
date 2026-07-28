import logoUrl from '../assets/img/logo.png';

interface BrandLogoProps {
  className?: string;
  decorative?: boolean;
}

export default function BrandLogo({
  className = '',
  decorative = false,
}: BrandLogoProps) {
  return (
    <img
      src={logoUrl}
      alt={decorative ? '' : 'Baanchan Darts'}
      aria-hidden={decorative || undefined}
      className={`block object-contain ${className}`}
      draggable={false}
    />
  );
}
