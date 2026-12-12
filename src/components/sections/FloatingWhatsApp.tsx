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
      className="fixed bottom-5 right-5 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-[#08090d] shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.2, duration: 0.5 }}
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
      <MessageCircle size={21} />
    </motion.a>
  );
}
