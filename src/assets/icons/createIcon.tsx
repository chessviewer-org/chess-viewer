import { createElement, type FC, type SVGProps } from 'react';

export type LucideIcon = FC<SVGProps<SVGSVGElement>>;

type IconNode = [tag: string, attributes: Record<string, string>];

const DEFAULT_ATTRIBUTES = {
  xmlns: 'http://www.w3.org/2000/svg',
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
} as const;

export function createLucideIcon(
  iconName: string,
  iconNode: IconNode[]
): LucideIcon {
  return function Icon({ className = '', children, ...attributes }) {
    return createElement(
      'svg',
      {
        ...DEFAULT_ATTRIBUTES,
        ...attributes,
        className: `lucide lucide-${iconName} ${className}`.trim()
      },
      ...iconNode.map(([tag, shape]) => createElement(tag, shape)),
      children
    );
  };
}
