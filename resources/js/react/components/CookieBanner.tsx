import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useT } from '@saucebase/react/i18n';

import { useEffect, useRef } from 'react';
import { raiseCorners } from '../../lib/corners';
import type { BannerPosition } from '../../lib/slots';

type Props = {
    /** Where it sits. A corner comes from core's slot; `bar` spans the bottom by itself. */
    position?: BannerPosition;
    /** Dark on a light page too. */
    dark?: boolean;
    /** The app has no optional cookies: only tell, and take one Accept. */
    notice?: boolean;
    /** The privacy policy's address. Without one, no link shows. */
    privacyUrl?: string;
    /** Agrees to every category. */
    onAccept?: () => void;
    /** Agrees to the required categories only. */
    onReject?: () => void;
    /** Asks to choose category by category. */
    onPreferences?: () => void;
};

/** Asks for consent to the optional cookies, over the page without blocking it. */
export function CookieBanner({
    position = 'bottom-left',
    dark = false,
    notice = false,
    privacyUrl,
    onAccept,
    onReject,
    onPreferences,
}: Props) {
    const t = useT();
    const banner = useRef<HTMLElement>(null);

    useEffect(() => {
        if (position === 'bar') {
            return raiseCorners(banner.current!);
        }
    }, [position]);

    // On a page with the sidebar, the bottom-left corner sits above the user menu, so a
    // signed-in visitor can still log out. `fixed`, because a margin would leave the corner's
    // box over the menu.
    return (
        <section
            ref={banner}
            className={cn(
                'bg-popover text-popover-foreground animate-in fade-in shadow-lg duration-300 motion-reduce:animate-none',
                dark && 'dark',
                position === 'bar'
                    ? 'slide-in-from-bottom-5 fixed inset-x-0 bottom-0 z-50 border-t'
                    : [
                          'w-[min(24rem,calc(100vw-3rem))] rounded-xl border',
                          position.startsWith('top')
                              ? 'slide-in-from-top-5'
                              : 'slide-in-from-bottom-5',
                          position === 'bottom-left' &&
                              '[body:has([data-slot=sidebar-footer])_&]:fixed [body:has([data-slot=sidebar-footer])_&]:bottom-18 [body:has([data-slot=sidebar-footer])_&]:left-6',
                      ],
            )}
            data-testid="cookie-banner"
            aria-label={t('Cookie consent')}
        >
            {/* In the bar, the navbar's container. */}
            <div
                className={cn(
                    'flex flex-col gap-4 p-4',
                    position === 'bar' &&
                        'mx-auto max-w-7xl px-6 md:flex-row md:items-center md:justify-between',
                )}
            >
                <p className="text-sm">
                    {notice
                        ? t('This site only uses the cookies it needs to work.')
                        : t(
                              'We use cookies to run this site. With your permission, we also use optional ones.',
                          )}{' '}
                    {privacyUrl && (
                        <a
                            href={privacyUrl}
                            className="underline underline-offset-4"
                        >
                            {t('Privacy policy')}
                        </a>
                    )}
                </p>
                {/* Reject looks like Accept on purpose: saying no must be as easy as saying yes. */}
                <div
                    className={cn(
                        'grid shrink-0 gap-2',
                        !notice && 'grid-cols-2',
                        position === 'bar' && 'md:flex',
                    )}
                >
                    {!notice && (
                        <Button data-testid="cookie-reject" onClick={onReject}>
                            {t('Reject all')}
                        </Button>
                    )}
                    <Button data-testid="cookie-accept" onClick={onAccept}>
                        {notice ? t('Accept') : t('Accept all')}
                    </Button>
                    {!notice && (
                        <Button
                            variant="ghost"
                            className="col-span-2"
                            data-testid="cookie-preferences"
                            onClick={onPreferences}
                        >
                            {t('Preferences')}
                        </Button>
                    )}
                </div>
            </div>
        </section>
    );
}
