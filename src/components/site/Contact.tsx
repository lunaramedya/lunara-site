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
  website: string;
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
  website: '',
};

const fieldClass =
  'peer h-16 w-full border-0 border-b border-[var(--color-border-strong)] bg-transparent px-0 pt-5 text-[16px] text-[var(--color-ink)] placeholder-transparent transition-colors focus:border-[var(--color-ink)] focus:outline-none';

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
        <input
          id={id}
          type={type}
          placeholder={label}
          className={cn(fieldClass, error && 'border-[var(--color-danger)]')}
          {...register(id, rules)}
        />
        <label
          htmlFor={id}
          className="mono pointer-events-none absolute left-0 top-1 text-[var(--color-muted)] transition-all peer-placeholder-shown:top-6 peer-placeholder-shown:text-[15px] peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-placeholder-shown:font-normal peer-focus:top-1 peer-focus:text-[11.5px] peer-focus:uppercase peer-focus:tracking-[0.08em] peer-focus:text-[var(--color-primary)]"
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
      <legend className="mono mb-1 text-[var(--color-muted)]">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input
              type="radio"
              value={option}
              className="peer sr-only"
              {...register(name, { required: 'Lütfen bir seçim yapın.' })}
            />
            <span className="inline-block border border-[var(--color-border)] px-4 py-2 text-[14px] text-[var(--color-muted)] transition peer-checked:border-[var(--color-primary)] peer-checked:bg-[var(--color-primary)] peer-checked:text-[var(--color-on-primary)] peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-primary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]">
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
    <Section id="contact">
      <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-12 lg:sticky lg:top-32 lg:self-start">
          <div>
            <p className="mono flex items-center gap-3 text-[var(--color-muted)]">
              <span className="text-[var(--color-primary)]">07</span>
              <span className="h-px w-6 bg-[var(--color-border-strong)]" />
              {section.badge}
            </p>
            <h2 className="font-display mt-8 text-[clamp(2.4rem,5vw,4.4rem)] font-medium leading-[0.98] tracking-[-0.04em] text-[var(--color-ink)]">
              {section.title}
            </h2>
            <p className="mt-6 max-w-md text-[17px] leading-8 text-[var(--color-muted)]">{section.subtitle}</p>
          </div>

          <ul className="border-t border-[var(--color-border-strong)]">
            {channels.map(({ icon: Icon, label, value, href }) => (
              <li key={label} className="border-b border-[var(--color-border)]">
                <a
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  onClick={() => logEvent({ eventType: 'cta', eventName: 'contact_channel_click', metadata: { channel: label } })}
                  className="group grid grid-cols-[28px_110px_1fr_auto] items-center gap-3 py-5"
                >
                  <Icon
                    size={16}
                    className="text-[var(--color-muted)] transition-colors group-hover:text-[var(--color-primary)]"
                  />
                  <span className="mono text-[var(--color-muted)]">{label}</span>
                  <span className="truncate text-[16px] text-[var(--color-ink)]">{value}</span>
                  <ArrowUpRight
                    size={16}
                    className="text-[var(--color-muted)] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--color-ink)]"
                  />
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
            'space-y-10 border bg-[var(--color-bg-soft)] p-6 transition-colors md:p-10',
            emphasized ? 'border-[var(--color-primary)]' : 'border-[var(--color-border)]',
          )}
        >
          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            <FloatingField
              id="name"
              label="Ad Soyad"
              register={register}
              error={errors.name}
              rules={{
                required: 'Ad soyad zorunludur.',
                minLength: { value: 2, message: 'En az 2 karakter.' },
                maxLength: { value: 120, message: 'En fazla 120 karakter.' },
              }}
            />
            <FloatingField
              id="company"
              label="İşletme adı"
              register={register}
              error={errors.company}
              rules={{
                required: 'İşletme adı zorunludur.',
                minLength: { value: 2, message: 'En az 2 karakter.' },
                maxLength: { value: 160, message: 'En fazla 160 karakter.' },
              }}
            />
            <FloatingField
              id="phone"
              type="tel"
              label="Telefon"
              register={register}
              error={errors.phone}
              rules={{
                required: 'Telefon zorunludur.',
                pattern: { value: /^(?=(?:\D*\d){10})[0-9+()\s.-]{10,20}$/, message: 'Geçerli bir telefon numarası girin.' },
              }}
            />
            <FloatingField
              id="email"
              type="email"
              label="E-posta"
              register={register}
              error={errors.email}
              rules={{
                required: 'E-posta zorunludur.',
                maxLength: { value: 160, message: 'En fazla 160 karakter.' },
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Geçerli bir e-posta girin.' },
              }}
            />
            <div className="sm:col-span-2">
              <FloatingField
                id="instagram"
                label="Instagram hesabı veya web siteniz"
                register={register}
                error={errors.instagram}
                rules={{
                  required: 'Bu alan zorunludur.',
                  minLength: { value: 2, message: 'En az 2 karakter.' },
                  maxLength: { value: 200, message: 'En fazla 200 karakter.' },
                }}
              />
            </div>
          </div>

          <ChipGroup name="sector" label="Sektörünüz" options={options.sectorOptions} register={register} error={errors.sector} />
          <ChipGroup
            name="interestedService"
            label="Neye ihtiyacınız var?"
            options={options.serviceOptions}
            register={register}
            error={errors.interestedService}
          />
          <ChipGroup
            name="monthlyAdBudget"
            label="Aylık reklam bütçeniz"
            options={options.budgetOptions}
            register={register}
            error={errors.monthlyAdBudget}
          />
          <ChipGroup
            name="primaryGoal"
            label="Öncelikli hedefiniz"
            options={options.goalOptions}
            register={register}
            error={errors.primaryGoal}
          />
          <ChipGroup
            name="creatorSupportNeeded"
            label="Video / içerik üretimi desteği ister misiniz?"
            options={options.creatorSupportOptions}
            register={register}
            error={errors.creatorSupportNeeded}
          />

          <div className="space-y-1">
            <label htmlFor="message" className="mono text-[var(--color-muted)]">
              Kısaca projenizi anlatın
            </label>
            <textarea
              id="message"
              rows={4}
              className={cn(
                'mt-2 w-full resize-y border-0 border-b border-[var(--color-border-strong)] bg-transparent px-0 py-3 text-[16px] leading-7 text-[var(--color-ink)] focus:border-[var(--color-ink)] focus:outline-none',
                errors.message && 'border-[var(--color-danger)]',
              )}
              {...register('message', {
                required: 'Mesaj zorunludur.',
                minLength: { value: 10, message: 'En az 10 karakter yazın.' },
                maxLength: { value: 3000, message: 'En fazla 3000 karakter yazabilirsiniz.' },
              })}
            />
            {errors.message?.message ? <p className="text-xs text-[var(--color-danger)]">{errors.message.message}</p> : null}
          </div>

          <div className="space-y-1">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-[var(--color-muted)]">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[var(--color-primary)]"
                {...register('kvkk', { required: 'Devam etmek için aydınlatma metnini okuduğunuzu onaylayın.' })}
              />
              <span>
                <a
                  href="#/kvkk"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--color-ink)] underline decoration-[var(--color-primary)] underline-offset-4"
                >
                  KVKK Aydınlatma Metni
                </a>
                ’ni okudum; bilgilerimin talebime dönüş yapılması amacıyla işlenmesini anladım.
              </span>
            </label>
            {errors.kvkk?.message ? <p className="text-xs text-[var(--color-danger)]">{errors.kvkk.message}</p> : null}
          </div>

          {/* Botlar için tuzak alan: gerçek ziyaretçiler görmez ve doldurmaz. */}
          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label htmlFor="contact-website">Web sitesi</label>
            <input id="contact-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="group inline-flex h-14 w-full items-center justify-between bg-[var(--color-primary)] px-6 text-[16px] font-medium text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-strong)] disabled:opacity-60"
          >
            {isSubmitting ? 'Gönderiliyor...' : 'Gönder'}
            <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </motion.form>
      </div>

      <Toast
        open={toast.open}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </Section>
  );
}
