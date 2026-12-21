import logoWm from '@/assets/logo-wm.png';
import { BRAND_NAME, BRAND_SUBTITLE } from '@/config/brand';

export function BrandLogo() {
  return (
    <div className="flex items-center gap-3">
      <img src={logoWm} alt="Logo WM Center" className="h-11 w-auto" />
      <div className="leading-tight">
        <p className="text-lg font-bold text-primary">{BRAND_NAME}</p>
        <p className="text-xs text-primary">{BRAND_SUBTITLE}</p>
      </div>
    </div>
  );
}