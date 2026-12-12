import { createContext, useContext, type ReactNode } from 'react';
import { defaultContent, type SiteContent } from '../data/defaultContent';

/**
 * Site içeriği şimdilik src/data altındaki dosyalardan gelir.
 * İleride bir yönetim paneli eklendiğinde içerik bu sağlayıcı üzerinden bir API'den okunabilir;
 * bileşenler yalnızca useSiteContent() kullandığı için başka bir yeri değiştirmek gerekmez.
 */
const SiteContentContext = createContext<{ content: SiteContent }>({ content: defaultContent });

export function SiteContentProvider({ children }: { children: ReactNode }) {
  return <SiteContentContext.Provider value={{ content: defaultContent }}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
