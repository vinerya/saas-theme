declare module 'react' {
  export function useState<T>(initialState: T | (() => T)): [T, (value: T | ((prev: T) => T)) => void];
  export function useEffect(effect: () => void | (() => void), deps?: any[]): void;
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: any[]): T;

  export interface FC<P = {}> {
    (props: P): JSX.Element | null;
  }

  const React: {
    FC: FC;
    useState: typeof useState;
    useEffect: typeof useEffect;
    useCallback: typeof useCallback;
  };

  export default React;
}

declare module 'react/jsx-runtime' {
  export const jsx: any;
  export const jsxs: any;
  export const Fragment: any;
}

declare module '@storybook/addons' {
  export const addons: any;
  export const types: any;
}

declare module '@storybook/api' {
  export const useAddonState: any;
  export const useChannel: any;
}

declare module '@storybook/components' {
  export const IconButton: any;
  export const WithTooltip: any;
  export const TooltipLinkList: any;
}

declare module '@storybook/core-events' {
  export const EVENTS: any;
}

declare module '@storybook/theming' {
  export const themes: any;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
}
