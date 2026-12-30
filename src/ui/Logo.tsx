import logoSrc from '@/assets/logo/Logo.svg?inline';

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return <img src={logoSrc} alt="" className={className} />;
}
