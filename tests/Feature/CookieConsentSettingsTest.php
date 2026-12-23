<?php

namespace Modules\CookieConsent\Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Modules\CookieConsent\Consent;
use Modules\CookieConsent\Enums\BannerPosition;
use Modules\CookieConsent\Filament\Pages\CookieConsentSettings as SettingsPage;
use Modules\CookieConsent\Settings\CookieConsentSettings;
use Tests\TestCase;

class CookieConsentSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_defaults(): void
    {
        $settings = app(CookieConsentSettings::class);

        $this->assertTrue($settings->enabled);
        $this->assertSame(BannerPosition::BottomLeft, $settings->position);
        $this->assertFalse($settings->dark);
        $this->assertSame([], $settings->disabled_categories);
        $this->assertSame(180, $settings->days);
        $this->assertSame(1, $settings->version);
    }

    public function test_settings_managers_can_save(): void
    {
        $this->actingAsManager();
        $this->get(SettingsPage::getUrl())->assertOk();

        Livewire::test(SettingsPage::class)
            ->assertSchemaStateSet(['categories' => ['analytics', 'marketing']])
            ->set('data.categories', ['analytics'])
            ->fillForm(['enabled' => false, 'position' => 'bar', 'dark' => true, 'days' => 90])
            ->call('save')
            ->assertHasNoFormErrors();

        $settings = new CookieConsentSettings;
        $this->assertFalse($settings->enabled);
        $this->assertSame(BannerPosition::Bar, $settings->position);
        $this->assertTrue($settings->dark);
        $this->assertSame(['marketing'], $settings->disabled_categories);
        $this->assertSame(90, $settings->days);
        $this->assertSame(1, $settings->version);
        Livewire::test(SettingsPage::class)->assertSchemaStateSet(['categories' => ['analytics']]);
    }

    /** With none ticked, the banner is a plain notice. */
    public function test_every_category_can_be_turned_off(): void
    {
        $this->actingAsManager();

        Livewire::test(SettingsPage::class)
            ->set('data.categories', [])
            ->call('save')
            ->assertHasNoFormErrors();

        $this->assertSame(['analytics', 'marketing'], (new CookieConsentSettings)->disabled_categories);
    }

    /** Browsers keep no cookie longer than 400 days. */
    public function test_the_days_have_limits(): void
    {
        $this->actingAsManager();

        foreach ([0, 401, null] as $days) {
            Livewire::test(SettingsPage::class)->fillForm(['days' => $days])->call('save')->assertHasFormErrors(['days']);
        }
    }

    public function test_everyone_can_be_asked_again(): void
    {
        $this->actingAsManager();
        $this->withUnencryptedCookie(Consent::COOKIE, '{"version":1,"choices":{"analytics":true,"marketing":true}}');

        Livewire::test(SettingsPage::class)->callAction('ask_again')->assertNotified();

        $this->assertSame(2, (new CookieConsentSettings)->version);
        $this->get('/')->assertCookieExpired(Consent::COOKIE);
    }

    public function test_panel_access_alone_does_not_allow_managing_it(): void
    {
        $user = $this->createUser();
        $user->givePermissionTo('access admin panel');

        $this->actingAs($user)->get(SettingsPage::getUrl())->assertForbidden();
    }

    private function actingAsManager(): void
    {
        $user = $this->createUser();
        $user->givePermissionTo(['access admin panel', 'manage settings']);
        $this->actingAs($user);
    }
}
