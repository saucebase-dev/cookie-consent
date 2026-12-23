<?php

namespace Modules\CookieConsent\Enums;

/** `resources/js/lib/slots.ts` has the slot for each. */
enum BannerPosition: string
{
    case TopLeft = 'top-left';
    case TopRight = 'top-right';
    case BottomLeft = 'bottom-left';
    case BottomRight = 'bottom-right';
    case Bar = 'bar';
}
