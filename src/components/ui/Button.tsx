import React from 'react';
import { cn } from '../../utils/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline';
type Size = 'sm' | 'md' | 'lg';

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
};

type ButtonAsButton = CommonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: never;
    asChild?: false;
  };

type ButtonAsLink = CommonProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    asChild?: false;
  };

type ButtonAsChild = CommonProps & {
  asChild: true;
  href?: never;
  children: React.ReactElement<{ className?: string }>;
};

type ButtonProps = ButtonAsButton | ButtonAsLink | ButtonAsChild;

const variantClasses: Record<Variant, string> = {
  primary: 'bg-[var(--color-ink)] text-[var(--color-bg)] hover:bg-[var(--color-primary-strong)]',
  secondary: 'border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:border-[var(--color-ink)]',
  ghost: 'bg-transparent text-[var(--color-ink)] hover:bg-[var(--color-surface)]',
  outline:
    'border border-[var(--color-border-strong)] bg-transparent text-[var(--color-ink)] hover:border-[var(--color-ink)] hover:bg-[var(--color-ink)] hover:text-[var(--color-bg)]',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-11 px-5 text-sm md:text-[15px]',
  lg: 'h-12 px-6 text-base',
};

function getClassName(variant: Variant, size: Size, className?: string): string {
  return cn(
    'inline-flex items-center justify-center gap-2 font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-60',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export function Button(props: ButtonAsChild): JSX.Element;
export function Button(props: ButtonAsLink): JSX.Element;
export function Button(props: ButtonAsButton): JSX.Element;
export function Button(props: ButtonProps): JSX.Element {
  if ('asChild' in props && props.asChild && React.isValidElement(props.children)) {
    const { variant = 'primary', size = 'md', className, children } = props;
    const merged = getClassName(variant, size, className);

    return React.cloneElement(children, {
      className: cn(merged, children.props.className),
    });
  }

  if ('href' in props && props.href) {
    const { variant = 'primary', size = 'md', className, href, ...anchorProps } = props;
    const merged = getClassName(variant, size, className);

    return (
      <a href={href} {...anchorProps} className={merged}>
        {props.children}
      </a>
    );
  }

  const buttonProps = props as ButtonAsButton;
  const {
    variant = 'primary',
    size = 'md',
    className,
    ...restButtonProps
  } = buttonProps;

  const merged = getClassName(variant, size, className);

  return (
    <button {...restButtonProps} className={merged}>
      {props.children}
    </button>
  );
}
