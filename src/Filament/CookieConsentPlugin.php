<?php

namespace Modules\CookieConsent\Filament;

use Filament\Contracts\Plugin;
use Filament\Panel;
use Saucebase\Core\Filament\ModulePlugin;

class CookieConsentPlugin implements Plugin
{
    use ModulePlugin;

    public function getModuleName(): string
    {
        return 'CookieConsent';
    }

    public function getId(): string
    {
        return 'cookie-consent';
    }

    public function boot(Panel $panel): void {}
}
