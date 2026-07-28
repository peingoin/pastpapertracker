import clsx, { type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * clsx alone is not enough: a component's base classes and a caller's override
 * both end up in the list, and the one that wins is whichever Tailwind emitted
 * later — not the caller's. twMerge resolves conflicts by class group, so
 * `w-32` passed in genuinely beats a `w-full` baked into the component.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
