import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { PricingPlan } from './types/site';
import { Contact } from './components/site/Contact';
import { Faq } from './components/site/Faq';
import { FinalCta } from './components/site/FinalCta';
import { Footer } from './components/site/Footer';
import { Hero } from './components/site/Hero';
import { KvkkPage } from './components/site/KvkkPage';
import { Manifesto } from './components/site/Manifesto';
import { Marquee } from './components/site/Marquee';
import { Navbar } from './components/site/Navbar';
import { Packages } from './components/site/Packages';
import { Process } from './components/site/Process';
import { Services } from './components/site/Services';
import { Work } from './components/site/Work';
import { FloatingWhatsApp } from './components/sections/FloatingWhatsApp';
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { Modal } from './components/ui/Modal';
import { Toast } from './components/ui/Toast';
import { useActiveSection } from './hooks/useActiveSection';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { submitContactForm } from './utils/contactApi';
import { logEvent } from './utils/logging';

type LeadFormValues = {
  name: string;
  phone: string;
  service: string;
  website: string;
};

type LeadSource = 'package_card' | 'generic_cta';
type ToastState = {
  open: boolean;
  type: 'success' | 'error';
  title: string;
  message: string;
};

const defaultLeadServiceOptions = [
  'Web Sitesi',
  'Performans Reklamı',
  'Sosyal Medya',
  'Reels & İçerik',
  'Yazılım & Otomasyon',
  'Demo site talebi',
  'Henüz emin değilim',
];

const planScopedServiceOptions: Record<string, string[]> = {
  foundation: ['Web Sitesi paketi', 'Web + Reklam paketi'],
  demand: ['Sosyal Medya paketi', 'Reklam Yönetimi paketi'],
  ads: ['Reklam Yönetimi paketi', 'Web + Reklam paketi'],
  operator: ['Web + Reklam paketi', 'Özel kapsam'],
};

const observedSections = ['hero', 'manifesto', 'services', 'process', 'work', 'packages', 'faq', 'contact', 'final-cta'];

type Page = 'site' | 'kvkk' | 'admin';

const AdminApp = lazy(() => import('./admin/AdminApp'));

function readPage(): Page {
  if (typeof window === 'undefined') {
    return 'site';
  }
  const hash = window.location.hash;
  if (hash.startsWith('#/kvkk')) return 'kvkk';
  if (hash.startsWith('#/admin') || window.location.pathname.startsWith('/admin')) return 'admin';
  return 'site';
}
const defaultLeadValues: LeadFormValues = { name: '', phone: '', service: '', website: '' };
const defaultToastState: ToastState = { open: false, type: 'success', title: '', message: '' };

function getLeadServiceOptions(plan: PricingPlan | null): string[] {
  if (!plan) {
    return defaultLeadServiceOptions;
  }

  return planScopedServiceOptions[plan.id] ?? defaultLeadServiceOptions;
}

function isPricingPlan(value: unknown): value is PricingPlan {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const data = value as Partial<PricingPlan>;
  return typeof data.id === 'string' && typeof data.name === 'string' && typeof data.priceTRY === 'string';
}

function App() {
  const [page, setPage] = useState<Page>(readPage);
  const [isLeadModalOpen, setLeadModalOpen] = useState(false);
  const [isContactHighlighted, setContactHighlighted] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null);
  const [leadSource, setLeadSource] = useState<LeadSource>('generic_cta');
  const [toastState, setToastState] = useState<ToastState>(defaultToastState);

  const activeSection = useActiveSection(observedSections);
  const scrollTo = useSmoothScroll(86);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    defaultValues: defaultLeadValues,
  });

  const navigateTo = useCallback(
    (id: string) => {
      scrollTo(id);

      if (id === 'contact') {
        setContactHighlighted(true);
      }

      logEvent({
        eventType: 'navigation',
        eventName: 'section_scroll',
        metadata: { target: id },
      });
    },
    [scrollTo],
  );

  const openLeadModal = useCallback(
    (planCandidate?: PricingPlan | null, source: LeadSource = 'generic_cta') => {
      const plan = isPricingPlan(planCandidate) ? planCandidate : null;
      const serviceOptions = getLeadServiceOptions(plan);
      const nextSource: LeadSource = plan ? source : 'generic_cta';

      setSelectedPlan(plan);
      setLeadSource(nextSource);
      reset({
        ...defaultLeadValues,
        service: serviceOptions[0] ?? '',
      });
      setLeadModalOpen(true);

      logEvent({
        eventType: 'cta',
        eventName: 'open_lead_modal',
        metadata: {
          source: nextSource,
          planId: plan?.id ?? null,
          planName: plan?.name ?? null,
        },
      });
    },
    [reset],
  );

  useEffect(() => {
    const handleHashChange = () => {
      setPage(readPage());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!isContactHighlighted) {
      return;
    }

    const timeout = setTimeout(() => setContactHighlighted(false), 1400);
    return () => clearTimeout(timeout);
  }, [isContactHighlighted]);

  useEffect(() => {
    logEvent({
      eventType: 'view',
      eventName: 'page_view',
      metadata: { section: 'hero' },
    });
  }, []);

  useEffect(() => {
    if (!activeSection) {
      return;
    }
    logEvent({
      eventType: 'view',
      eventName: 'section_view',
      metadata: { section: activeSection },
    });
  }, [activeSection]);

  const handleLeadSubmit = async (values: LeadFormValues) => {
    try {
      logEvent({
        eventType: 'form',
        eventName: 'lead_submit',
        metadata: {
          planId: selectedPlan?.id ?? null,
          planName: selectedPlan?.name ?? null,
          service: values.service,
        },
      });
      await submitContactForm({
        kind: 'lead',
        name: values.name,
        phone: values.phone,
        service: values.service,
        website: values.website,
        planId: selectedPlan?.id,
        planName: selectedPlan?.name,
        planPrice: selectedPlan?.priceTRY,
        source: leadSource,
      });
      reset();
      setSelectedPlan(null);
      setLeadSource('generic_cta');
      setLeadModalOpen(false);
      setToastState({
        open: true,
        type: 'success',
        title: 'Talebiniz alındı',
        message: 'Mesajınız başarı ile gönderilmiştir. En kısa sürede size dönüş yapılacaktır.',
      });
    } catch (error) {
      setToastState({
        open: true,
        type: 'error',
        title: 'Gönderim başarısız',
        message: error instanceof Error ? error.message : 'Mesaj gönderilirken bir hata oluştu.',
      });
    }
  };

  const closeLeadModal = () => {
    setLeadModalOpen(false);
    setSelectedPlan(null);
    setLeadSource('generic_cta');
    reset(defaultLeadValues);
  };

  const activeLeadServiceOptions = getLeadServiceOptions(selectedPlan);

  if (page === 'admin') {
    return (
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-[var(--color-muted)]">Yükleniyor…</div>}>
        <AdminApp />
      </Suspense>
    );
  }

  if (page === 'kvkk') {
    return (
      <div className="grain relative bg-[var(--color-bg)]">
        <KvkkPage />
      </div>
    );
  }

  return (
    <div className="grain relative overflow-x-clip bg-[var(--color-bg)]">
      <Navbar activeSection={activeSection} onNavigate={navigateTo} onOpenLeadModal={openLeadModal} />

      <main className="relative">
        <Hero onNavigate={navigateTo} onOpenLeadModal={openLeadModal} />
        <Marquee />
        <Manifesto />
        <Services onOpenLeadModal={openLeadModal} />
        <Process />
        <Work onOpenLeadModal={openLeadModal} />
        <Packages onOpenLeadModal={openLeadModal} />
        <Faq />
        <Contact emphasized={isContactHighlighted} />
        <FinalCta onOpenLeadModal={openLeadModal} />
      </main>

      <Footer onNavigate={navigateTo} />
      <FloatingWhatsApp />

      <Modal
        open={isLeadModalOpen}
        onClose={closeLeadModal}
        title={selectedPlan ? `${selectedPlan.name} paketi` : 'Ön görüşme planlayalım'}
      >
        <form className="space-y-4" onSubmit={handleSubmit(handleLeadSubmit)} noValidate>
          <Input
            id="lead-name"
            label="Ad Soyad"
            placeholder="Adınız Soyadınız"
            error={errors.name?.message}
            {...register('name', {
              required: 'Ad soyad zorunludur.',
              minLength: { value: 2, message: 'En az 2 karakter.' },
              maxLength: { value: 120, message: 'En fazla 120 karakter.' },
            })}
          />

          <Input
            id="lead-phone"
            label="Telefon"
            placeholder="05xx xxx xx xx"
            error={errors.phone?.message}
            {...register('phone', {
              required: 'Telefon zorunludur.',
              pattern: {
                value: /^(?=(?:\D*\d){10})[0-9+()\s.-]{10,20}$/,
                message: 'Geçerli bir telefon numarası girin.',
              },
            })}
          />

          {selectedPlan ? (
            <div className="border-l-2 border-[var(--color-primary)] bg-[var(--color-surface)] p-4 text-sm text-[var(--color-muted)]">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--color-primary)]">
                Seçilen paket
              </span>
              <span className="mt-2 block text-lg font-semibold text-[var(--color-ink)]">{selectedPlan.name}</span>
              <span className="mt-1 block text-sm text-[var(--color-primary-strong)]">{selectedPlan.priceTRY}</span>
            </div>
          ) : null}

          <div className="space-y-2">
            <label htmlFor="lead-service" className="mono block text-[var(--color-muted)]">
              {selectedPlan ? 'Bu paket için uygun hizmet' : 'İlgilendiğiniz Hizmet'}
            </label>
            <select
              id="lead-service"
              className="h-12 w-full [&>option]:bg-[#0d0f15] border-0 border-b border-[var(--color-border-strong)] bg-transparent px-0 text-[16px] text-[var(--color-ink)] focus:border-[var(--color-ink)] focus:outline-none"
              {...register('service', { required: 'Hizmet seçimi zorunludur.' })}
            >
              <option value="">Seçiniz</option>
              {activeLeadServiceOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.service?.message ? <p className="text-xs text-[var(--color-danger)]">{errors.service.message}</p> : null}
          </div>

          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label htmlFor="lead-website">Web sitesi</label>
            <input id="lead-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
          </div>

          <p className="text-xs leading-5 text-[var(--color-muted)]">
            Bilgileriniz yalnızca size dönüş yapmak için kullanılır. Ayrıntılar{' '}
            <a
              href="#/kvkk"
              target="_blank"
              rel="noreferrer"
              className="text-[var(--color-ink)] underline decoration-[var(--color-primary)] underline-offset-4"
            >
              KVKK Aydınlatma Metni
            </a>
            ’nde.
          </p>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Gönderiliyor...' : 'Beni arayın'}
          </Button>
        </form>
      </Modal>

      <Toast
        open={toastState.open}
        type={toastState.type}
        title={toastState.title}
        message={toastState.message}
        onClose={() => setToastState((current) => ({ ...current, open: false }))}
      />
    </div>
  );
}

export default App;
