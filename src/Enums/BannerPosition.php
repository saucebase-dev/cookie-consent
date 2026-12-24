<?php

namespace Modules\CookieConsent\Enums;

use Filament\Support\Contracts\HasLabel;

/** `resources/js/lib/slots.ts` has the slot for each. */
enum BannerPosition: string implements HasLabel
{
    case TopLeft = 'top-left';
    case TopRight = 'top-right';
    case BottomLeft = 'bottom-left';
    case BottomRight = 'bottom-right';
    case Bar = 'bar';

    public function getLabel(): string
    {
        return match ($this) {
            self::TopLeft => __('Top left'),
            self::TopRight => __('Top right'),
            self::BottomLeft => __('Bottom left'),
            self::BottomRight => __('Bottom right'),
            self::Bar => __('Bar along the bottom'),
        };
    }
}
