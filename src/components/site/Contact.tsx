import { motion } from 'framer-motion';
import { ArrowUpRight, Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { useForm, type FieldError, type UseFormRegister } from 'react-hook-form';
import { useSiteContent } from '../../context/SiteContentContext';
import { submitContactForm } from '../../utils/contactApi';
import { cn } from '../../utils/cn';
import { logEvent } from '../../utils/logging';
import { Section } from '../common/Section';
import { Toast } from '../ui/Toast';

type FormValues = {
  name: string;
  company: string;
  phone: string;
  email: string;
  instagram: string;
  sector: string;
  interestedService: string;
  monthlyAdBudget: string;
  primaryGoal: string;
  creatorSupportNeeded: string;
  message: string;
  kvkk: boolean;
};

const defaults: FormValues = {
  name: '',
  company: '',
  phone: '',
  email: '',
  instagram: '',
  sector: '',
  interestedService: '',
  monthlyAdBudget: '',
  primaryGoal: '',
  creatorSupportNeeded: '',
  message: '',
  kvkk: false,
};

const fieldClass =
  'peer h-14 w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 pt-4 text-[15px] text-[var(--color-ink)] placeholder-transparent transition focus:border-[var(--color-ink)] focus:bg-white focus:outline-none';

function FloatingField({
  id,
  label,
  type = 'text',
  register,
  rules,
  error,
}: {
  id: keyof FormValues;
  label: string;
  type?: string;
  register: UseFormRegister<FormValues>;
  rules: Parameters<UseFormRegister<FormValues>>[1];
  error?: FieldError;
}) {
  return (
    <div className="space-y-1">
      <div className="relative">
        <input id={id} type={type} placeholder={label} className={cn(fieldClass, error && 'border-[var(--color-danger)]')} {...register(id, rules)} />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-4 top-2 text-[11px] text-[var(--color-muted)] transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-sm peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-[var(--color-ink)]"
        >
          {label}
        </label>
      </div>
      {error?.message ? <p className="text-xs text-[var(--color-danger)]">{error.message}</p> : null}
    </div>
  );
}

function ChipGroup({
  name,
  label,
  options,
  register,
  error,
}: {
  name: keyof FormValues;
  label: string;
  options: string[];
  register: UseFormRegister<FormValues>;
  error?: FieldError;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-[var(--color-ink)]">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input type="radio" value={option} className="peer sr-only" {...register(name, { required: 'Lütfen bir seçim yapın.' })} />
            <span className="inline-block rounded-full border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-muted)] transition peer-checked:border-[var(--color-ink)] peer-checked:bg-[var(--color-ink)] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-primary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]">
              {option}
            </span>
          </label>
        ))}
      </div>
      {error?.message ? <p className="text-xs text-[var(--color-danger)]">{error.message}</p> : null}
    </fieldset>
  );
}

export function Contact({ emphasized }: { emphasized: boolean }) {
  const { content } = useSiteContent();
  const section = content.contactSection;
  const options = content.contactFormOptions;
  const info = content.contactInfo;
  const [toast, setToast] = useState({ open: false, type: 'success' as 'success' | 'error', title: '', message: '' });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ defaultValues: defaults });

  const onSubmit = async ({ kvkk: _consent, ...values }: FormValues) => {
    try {
      logEvent({
        eventType: 'form',
        eventName: 'contact_submit',
        metadata: { interestedService: values.interestedService, sector: values.sector, primaryGoal: values.primaryGoal },
      });
      await submitContactForm({ kind: 'contact', ...values });
      reset(defaults);
      setToast({ open: true, type: 'success', title: 'Mesajınız ulaştı', message: 'En kısa sürede size dönüş yapacağız.' });
    } catch (error) {
      setToast({
        open: true,
        type: 'error',
        title: 'Gönderilemedi',
        message: error instanceof Error ? error.message : 'Mesaj gönderilirken bir hata oluştu.',
      });
    }
  };

  const channels = [
    { icon: Phone, label: 'Telefon', value: info.phone, href: `tel:${info.phone.replace(/\s/g, '')}` },
    { icon: MessageCircle, label: 'WhatsApp', value: 'Hemen yazın', href: `https://wa.me/${info.whatsapp}` },
    { icon: Mail, label: 'E-posta', value: info.email, href: `mailto:${info.email}` },
    { icon: Instagram, label: 'Instagram', value: info.instagramHandle, href: info.instagramUrl },
  ];

  return (
    <Section id="contact" className="bg-[var(--color-bg-soft)]">
      <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-10 lg:sticky lg:top-32 lg:self-start">
          <div className="space-y-5">
            <p className="eyebrow flex items-center gap-3 border-t border-[var(--color-border-strong)] pt-5">
              <span className="tabular-nums text-[var(--color-ink)]">07</span>
              <span>{section.badge}</span>
            </p>
            <h2 className="font-display text-[clamp(2.1rem,4vw,3.4rem)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--color-ink)]">
              {section.title}
            </h2>
            <p className="text-base leading-7 text-[var(--color-muted)]">
              {section.subtitle}
            </p>
          </div>

          <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {channels.map(({ icon: Icon, label, value, href }) => (
              <li key={label}>
                <a
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  onClick={() => logEvent({ eventType: 'cta', eventName: 'contact_channel_click', metadata: { channel: label } })}
                  className="group flex items-center gap-4 py-4 transition"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)]">
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-[var(--color-muted)]">{label}</span>
                    <span className="block truncate text-[15px] font-medium text-[var(--color-ink)]">{value}</span>
                  </span>
                  <ArrowUpRight size={16} className="text-[var(--color-muted)] transition group-hover:text-[var(--color-ink)]" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <motion.form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          animate={emphasized ? { scale: [1, 1.01, 1] } : undefined}
          transition={{ duration: 0.6 }}
          className={cn(
            'space-y-8 rounded-2xl border bg-[var(--color-surface)] p-6 shadow-[0_24px_60px_-40px_rgba(13,15,28,0.35)] md:p-10',
            emphasized ? 'border-[var(--color-ink)]' : 'border-[var(--color-border)]',
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingField id="name" label="Ad Soyad" register={register} error={errors.name} rules={{ required: 'Ad soyad zorunludur.', minLength: { value: 2, message: 'En az 2 karakter.' } }} />
            <FloatingField id="company" label="İşletme adı" register={register} error={errors.company} rules={{ required: 'İşletme adı zorunludur.', minLength: { value: 2, message: 'En az 2 karakter.' } }} />
            <FloatingField id="phone" type="tel" label="Telefon" register={register} error={errors.phone} rules={{ required: 'Telefon zorunludur.', minLength: { value: 10, message: 'Telefon en az 10 karakter olmalı.' } }} />
            <FloatingField
              id="email"
              type="email"
              label="E-posta"
              register={register}
              error={errors.email}
              rules={{ required: 'E-posta zorunludur.', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Geçerli bir e-posta girin.' } }}
            />
            <div className="sm:col-span-2">
              <FloatingField id="instagram" label="Instagram hesabı veya web siteniz" register={register} error={errors.instagram} rules={{ required: 'Bu alan zorunludur.', minLength: { value: 2, message: 'En az 2 karakter.' } }} />
            </div>
          </div>

          <ChipGroup name="sector" label="Sektörünüz" options={options.sectorOptions} register={register} error={errors.sector} />
          <ChipGroup name="interestedService" label="Neye ihtiyacınız var?" options={options.serviceOptions} register={register} error={errors.interestedService} />
          <ChipGroup name="monthlyAdBudget" label="Aylık reklam bütçeniz" options={options.budgetOptions} register={register} error={errors.monthlyAdBudget} />
          <ChipGroup name="primaryGoal" label="Öncelikli hedefiniz" options={options.goalOptions} register={register} error={errors.primaryGoal} />
          <ChipGroup name="creatorSupportNeeded" label="Video / içerik üretimi desteği ister misiniz?" options={options.creatorSupportOptions} register={register} error={errors.creatorSupportNeeded} />

          <div className="space-y-1">
            <label htmlFor="message" className="text-sm font-medium text-[var(--color-ink)]">
              Kısaca projenizi anlatın
            </label>
            <textarea
              id="message"
              rows={4}
              className={cn(
                'w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-[15px] text-[var(--color-ink)] focus:border-[var(--color-ink)] focus:bg-white focus:outline-none',
                errors.message && 'border-[var(--color-danger)]',
              )}
              {...register('message', { required: 'Mesaj zorunludur.', minLength: { value: 10, message: 'En az 10 karakter yazın.' } })}
            />
            {errors.message?.message ? <p className="text-xs text-[var(--color-danger)]">{errors.message.message}</p> : null}
          </div>

          <div className="space-y-1">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-[var(--color-muted)]">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-ink)]" {...register('kvkk', { required: 'Devam etmek için aydınlatma metnini okuduğunuzu onaylayın.' })} />
              <span>
                <a href="#/kvkk" target="_blank" rel="noreferrer" className="text-[var(--color-ink)] underline decoration-[var(--color-border-strong)] underline-offset-4">
                  KVKK Aydınlatma Metni
                </a>
                ’ni okudum; bilgilerimin talebime dönüş yapılması amacıyla işlenmesini anladım.
              </span>
            </label>
            {errors.kvkk?.message ? <p className="text-xs text-[var(--color-danger)]">{errors.kvkk.message}</p> : null}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] text-base font-medium text-white transition hover:bg-[var(--color-navy-soft)] disabled:opacity-60"
          >
            {isSubmitting ? 'Gönderiliyor...' : 'Gönder'}
            <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </motion.form>
      </div>

      <Toast open={toast.open} type={toast.type} title={toast.title} message={toast.message} onClose={() => setToast((t) => ({ ...t, open: false }))} />
    </Section>
  );
}
