<?php

use Spatie\LaravelSettings\Migrations\SettingsMigration;

return new class extends SettingsMigration
{
    public function up(): void
    {
        $this->migrator->add('cookie-consent.enabled', true);
        $this->migrator->add('cookie-consent.position', 'bottom-left');
        $this->migrator->add('cookie-consent.dark', false);
        $this->migrator->add('cookie-consent.disabled_categories', []);
        $this->migrator->add('cookie-consent.days', 180);
        $this->migrator->add('cookie-consent.version', 1);
    }
};
