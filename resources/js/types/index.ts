import type { BannerPosition } from '../lib/slots';

export interface CookieCategory {
    key: string;
    label: string;
    description: string;
    /** Always on: the visitor can't turn it off. */
    required: boolean;
}

export interface CookieConsent {
    /** When the server sent it, in milliseconds. The browser's history brings back older ones. */
    at: number;
    /** Off, nobody is asked and only the required categories are listed. */
    enabled: boolean;
    /** The policy version the visitor is asked about. */
    version: number | string;
    /** Where the banner sits. */
    position: BannerPosition;
    /** Whether the banner is dark on a light page too. */
    dark: boolean;
    /** Whether the visitor answered the current policy version, whatever the answer. */
    answered: boolean;
    /** Every category, required ones included. */
    granted: Record<string, boolean>;
    categories: CookieCategory[];
}
