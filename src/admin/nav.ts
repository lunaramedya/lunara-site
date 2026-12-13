import {
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarClock,
  Columns3,
  Download,
  FileSignature,
  Globe,
  History,
  Inbox,
  KeyRound,
  MessageCircleReply,
  Package,
  PlusCircle,
  Scale,
  Search,
  Send,
  ShieldOff,
  SlidersHorizontal,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';

export type Tab = 'ozet' | 'bugun' | 'bul' | 'isletmeler' | 'pano' | 'talepler' | 'ayarlar' | 'ret' | 'geri';

export const TAB_IDS: Tab[] = ['ozet', 'bugun', 'bul', 'isletmeler', 'pano', 'talepler', 'ayarlar', 'ret', 'geri'];

export const TAB_TITLES: Record<Tab, { title: string; desc: string }> = {
  ozet: { title: 'Özet', desc: 'Günün durumu, satış hunisi ve takip edilecekler' },
  bugun: { title: 'Bugünün işleri', desc: 'Bugün yazılacak işletmeler ve takip günü gelenler, taslakları hazır' },
  bul: { title: 'Müşteri bul', desc: 'Ücretsiz harita kaynaklarından bölge ve sektöre göre işletme ara' },
  isletmeler: { title: 'İşletmeler', desc: 'Bulunan işletmeler, puanları ve aşamaları' },
  pano: { title: 'Satış panosu', desc: 'İşletmeleri aşamalarına göre sütunlarda gör ve taşı' },
  talepler: { title: 'Gelen talepler', desc: 'Site formundan ve demo sayfalarından gelenler' },
  ayarlar: { title: 'Ayarlar', desc: 'Bağlantılar, şirket bilgileri, gönderim ve paketler' },
  geri: { title: 'Geri al', desc: 'Yanlışlıkla yapılan aşama değişikliklerini, birleştirmeleri geri al; işletmeleri Yeni’ye döndür' },
  ret: { title: 'Ret listesi', desc: 'Bir daha mesaj almak istemeyen işletmeler' },
};

export type Tool = {
  key: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  tab?: Tab;
  query?: Record<string, string>;
  action?: 'exportCsv';
};

export type ToolGroup = { title: string; tools: Tool[] };

export const TOOL_GROUPS: ToolGroup[] = [
  {
    title: 'Genel',
    tools: [
      { key: 'ozet', label: 'Özet', desc: 'Huni, takipler ve hangi kanalın işe yaradığı', icon: BarChart3, tab: 'ozet' },
      { key: 'bugun', label: 'Bugünün işleri', desc: 'Bugün yazılacaklar ve takipler, mesajlar hazır', icon: CalendarCheck, tab: 'bugun' },
      { key: 'geri', label: 'Geri al', desc: 'Yanlışlıkla yapılanları geri al, işletmeleri Yeni’ye döndür', icon: RotateCcw, tab: 'geri' },
    ],
  },
  {
    title: 'Müşteri bulma',
    tools: [
      { key: 'bul', label: 'Müşteri bul', desc: 'Bölge ve sektörle işletme ara', icon: Search, tab: 'bul' },
      { key: 'elle', label: 'Elle işletme ekle', desc: 'Tanıdığın bir işletmeyi listeye kendin ekle', icon: PlusCircle, tab: 'bul', query: { bolum: 'elle' } },
      { key: 'gecmis', label: 'Arama geçmişi', desc: 'Daha önce yaptığın aramalar ve sonuçları', icon: History, tab: 'bul', query: { bolum: 'gecmis' } },
    ],
  },
  {
    title: 'Satış',
    tools: [
      { key: 'isletmeler', label: 'Tüm işletmeler', desc: 'Liste, filtreler ve toplu site incelemesi', icon: Building2, tab: 'isletmeler' },
      { key: 'pano', label: 'Satış panosu', desc: 'Aşama sütunlarında işletmeleri ilerlet', icon: Columns3, tab: 'pano' },
      { key: 'takip', label: 'Bugün takip edilecekler', desc: 'Takip günü gelen ya da geçen işletmeler', icon: CalendarClock, tab: 'isletmeler', query: { followUp: 'bugun', sort: 'takip' } },
      { key: 'sitesiz', label: 'Sitesi olmayanlar', desc: 'Web sitesi satışı için en sıcak liste', icon: Globe, tab: 'isletmeler', query: { website: 'yok' } },
      { key: 'iletildi', label: 'Mesaj atılanlar', desc: 'Mesajı gitmiş, yanıt bekleyen işletmeler', icon: Send, tab: 'isletmeler', query: { stage: 'iletildi', sort: 'takip' } },
      { key: 'yanit', label: 'Yanıt verenler', desc: 'Dönüş yapan, görüşmeye hazır işletmeler', icon: MessageCircleReply, tab: 'isletmeler', query: { stage: 'yanit' } },
      { key: 'teklif', label: 'Teklif verilenler', desc: 'Teklif gönderilmiş, karar bekleyenler', icon: FileSignature, tab: 'isletmeler', query: { stage: 'teklif' } },
      { key: 'csv', label: 'Listeyi indir (CSV)', desc: 'Tüm işletmeleri Excel’de açılacak dosya olarak indir', icon: Download, action: 'exportCsv' },
    ],
  },
  {
    title: 'İletişim',
    tools: [
      { key: 'talepler', label: 'Gelen talepler', desc: 'Site formu ve demo sayfalarından gelenler', icon: Inbox, tab: 'talepler' },
      { key: 'ret', label: 'Ret listesi', desc: 'Mesaj istemeyenler, bir daha yazılmaz', icon: ShieldOff, tab: 'ret' },
    ],
  },
  {
    title: 'Ayarlar',
    tools: [
      { key: 'baglantilar', label: 'Bağlantılar', desc: 'Google, Instagram ve yapay zekâ anahtarlarının durumu', icon: KeyRound, tab: 'ayarlar', query: { bolum: 'baglantilar' } },
      { key: 'sirket', label: 'Şirket ve yasal bilgiler', desc: 'Unvan, MERSİS, İYS ve ret satırı', icon: Scale, tab: 'ayarlar', query: { bolum: 'sirket' } },
      { key: 'gonderim', label: 'Gönderim düzeni', desc: 'Günlük sınırlar, takip günleri ve kanal payı', icon: Send, tab: 'ayarlar', query: { bolum: 'gonderim' } },
      { key: 'arama', label: 'Arama ve sınırlar', desc: 'Varsayılan bölge, yarıçap ve API kotası', icon: SlidersHorizontal, tab: 'ayarlar', query: { bolum: 'arama' } },
      { key: 'paketler', label: 'Paketler ve fiyatlar', desc: 'Teklif ve demo sayfasında görünen paketler', icon: Package, tab: 'ayarlar', query: { bolum: 'paketler' } },
    ],
  },
];

/** Sol paneldeki sabit kısayollar. */
export const PINNED: string[] = ['ozet', 'bugun', 'bul', 'isletmeler', 'pano', 'takip', 'talepler', 'geri', 'ayarlar'];

export const ALL_TOOLS: Tool[] = TOOL_GROUPS.flatMap((g) => g.tools);

export function toolHref(tool: Tool) {
  if (!tool.tab) return undefined;
  const qs = tool.query ? `?${new URLSearchParams(tool.query).toString()}` : '';
  return `#/admin/${tool.tab}${qs}`;
}

export type Route = { tab: Tab; id: number | null; query: URLSearchParams; raw: string };

export function readRoute(): Route {
  const [path, qs = ''] = window.location.hash.split('?');
  const parts = path.replace(/^#\/admin\/?/, '').split('/');
  const tab = (TAB_IDS.find((t) => t === parts[0]) ?? 'ozet') as Tab;
  const id = parts[1] ? Number(parts[1]) : null;
  return { tab, id: id && Number.isFinite(id) ? id : null, query: new URLSearchParams(qs), raw: window.location.hash };
}

/** Şu an hangi aracın açık olduğunu bulur (en çok eşleşen sorgu kazanır). */
export function activeToolKey(route: Route): string | null {
  let best: { key: string; score: number } | null = null;
  for (const tool of ALL_TOOLS) {
    if (!tool.tab || tool.tab !== route.tab) continue;
    const entries = Object.entries(tool.query ?? {});
    if (entries.some(([k, v]) => route.query.get(k) !== v)) continue;
    const score = entries.length;
    if (!best || score > best.score) best = { key: tool.key, score };
  }
  return best?.key ?? null;
}
