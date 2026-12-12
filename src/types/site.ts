export type NavItem = {
  id: string;
  label: string;
  href: string;
};

export type ProblemItem = {
  id: string;
  title: string;
  description: string;
};

export type ServiceItem = {
  id: string;
  title: string;
  description: string;
  tags: string[];
};

export type PhaseStep = {
  id: string;
  phase: string;
  title: string;
  description: string;
};

export type CaseStudy = {
  id: string;
  title: string;
  category: string;
  challenge?: string;
  changed: string;
  impact?: string;
  image?: string;
  monogram?: string;
};

export type PricingPlan = {
  id: string;
  name: string;
  priceTRY: string;
  /** Fiyatın yanında küçük yazı: "/ ay", "tek sefer" */
  period?: string;
  badge?: string;
  bestFor: string;
  description: string;
  outcome: string;
  includes: string[];
  recommended?: boolean;
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type LegalSection = {
  id: string;
  heading: string;
  body: string;
};

export type ContactInfo = {
  phone: string;
  email: string;
  whatsapp: string;
  instagramHandle: string;
  instagramUrl: string;
};

export type SocialLink = {
  id: string;
  label: string;
  href: string;
};
