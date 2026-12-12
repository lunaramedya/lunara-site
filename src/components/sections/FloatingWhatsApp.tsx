import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { logEvent } from '../../utils/logging';

export function FloatingWhatsApp() {
  const { content } = useSiteContent();
  return (
    <motion.a
      href={`https://wa.me/${content.contactInfo.whatsapp}`}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(13,15,28,0.35)]"
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      aria-label="WhatsApp'tan yaz"
      onClick={() =>
        logEvent({
          eventType: 'cta',
          eventName: 'whatsapp_click',
        })
      }
    >
      <MessageCircle size={24} />
    </motion.a>
  );
}
