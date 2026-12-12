import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { SiteContentProvider } from './context/SiteContentContext';
import { contactInfo, faqs, pricingPlans, services, socialLinks } from './data/siteData';

/** Derleme sırasında sayfanın HTML'ini üretir; JavaScript çalıştırmayan arama ve yapay zeka botları içeriği görür. */
export function render(): string {
  return renderToString(
    <StrictMode>
      <SiteContentProvider>
        <App />
      </SiteContentProvider>
    </StrictMode>,
  );
}

export const seoData = { contactInfo, faqs, pricingPlans, services, socialLinks };
