/** Where core renders the banner for each `cookie-consent.position`. */
export const slots = {
    'top-left': 'app::corner.top-left',
    'top-right': 'app::corner.top-right',
    'bottom-left': 'app::corner.bottom-left',
    'bottom-right': 'app::corner.bottom-right',
    bar: 'app::page.after',
} as const;

export type BannerPosition = keyof typeof slots;
