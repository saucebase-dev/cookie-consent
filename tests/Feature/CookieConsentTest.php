<?php

namespace Modules\CookieConsent\Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia;
use Modules\CookieConsent\Consent;
use Modules\CookieConsent\Enums\BannerPosition;
use Modules\CookieConsent\Events\ConsentUpdated;
use Modules\CookieConsent\Settings\CookieConsentSettings;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class CookieConsentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['cookie-consent.categories' => [
            'necessary' => ['label' => 'Necessary', 'description' => '', 'required' => true],
            'analytics' => ['label' => 'Analytics', 'description' => ''],
            'marketing' => ['label' => 'Marketing', 'description' => ''],
        ]]);
    }

    public function test_a_new_visitor_has_only_the_required_categories(): void
    {
        $this->assertConsent(false, ['necessary' => true, 'analytics' => false, 'marketing' => false]);
    }

    public function test_the_answer_is_kept_for_the_next_visit(): void
    {
        $this->answer(['analytics' => true, 'marketing' => false]);

        $this->assertConsent(true, ['necessary' => true, 'analytics' => true, 'marketing' => false]);
    }

    public function test_rejecting_everything_is_an_answer_too(): void
    {
        $this->answer(['analytics' => false, 'marketing' => false]);

        $this->assertConsent(true, ['necessary' => true, 'analytics' => false, 'marketing' => false]);
    }

    public function test_consent_can_be_withdrawn(): void
    {
        $this->answer(['analytics' => true, 'marketing' => true]);
        $this->answer(['analytics' => false, 'marketing' => true]);

        $this->assertConsent(true, ['necessary' => true, 'analytics' => false, 'marketing' => true]);
    }

    public function test_a_category_key_can_have_a_dot(): void
    {
        config(['cookie-consent.categories' => ['ads.google' => ['label' => 'Google Ads', 'description' => '']]]);

        $this->answer(['ads.google' => true]);

        $this->assertConsent(true, ['ads.google' => true]);
    }

    public function test_a_new_policy_version_asks_again(): void
    {
        $this->answer(['analytics' => true, 'marketing' => true]);
        $this->settings(['version' => 2]);

        $this->assertConsent(false, ['necessary' => true, 'analytics' => false, 'marketing' => false]);
    }

    /** Or an old page from the browser's history, which still has the old version, would accept it. */
    public function test_an_answer_to_an_old_version_is_deleted(): void
    {
        $this->answer(['analytics' => true, 'marketing' => true]);
        $this->get('/')->assertCookieMissing(Consent::COOKIE);

        $this->settings(['version' => 2]);

        $this->get('/')->assertCookieExpired(Consent::COOKIE);
    }

    /** A page that only polls for its own data would otherwise keep the old policy. */
    public function test_a_partial_reload_of_something_else_carries_it_too(): void
    {
        // `reloadOnly` looks for the page's file, which an app may take from core.
        config(['inertia.testing.ensure_pages_exist' => false]);

        $this->get('/')->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->reloadOnly('errors', fn (AssertableInertia $reload): AssertableInertia => $reload->has('cookieConsent')));
    }

    /** The browser reads the cookie too, so it is plain text that a visitor can edit. */
    #[DataProvider('brokenCookies')]
    public function test_a_broken_cookie_is_no_answer(string $value): void
    {
        $this->withUnencryptedCookie(Consent::COOKIE, $value);

        $this->assertConsent(false, ['necessary' => true, 'analytics' => false, 'marketing' => false]);
    }

    /** @return array<string, array{string}> */
    public static function brokenCookies(): array
    {
        return [
            'not json' => ['{"version":1'],
            'not an object' => ['1'],
            'no choices' => ['{"version":1}'],
            'choices of the wrong type' => ['{"version":1,"choices":"analytics"}'],
        ];
    }

    public function test_only_a_plain_yes_grants_a_category(): void
    {
        $this->withUnencryptedCookie(Consent::COOKIE, '{"version":1,"choices":{"analytics":"no","marketing":true}}');

        $this->assertConsent(true, ['necessary' => true, 'analytics' => false, 'marketing' => true]);
    }

    public function test_every_optional_category_needs_an_answer(): void
    {
        $this->post(route('cookie-consent.store'), ['version' => 1, 'choices' => ['analytics' => true]])
            ->assertSessionHasErrors('choices.marketing')
            ->assertCookieMissing(Consent::COOKIE);
    }

    public function test_an_answer_to_a_policy_that_changed_meanwhile_is_refused(): void
    {
        $this->settings(['version' => 2]);

        $this->post(route('cookie-consent.store'), ['version' => 1, 'choices' => ['analytics' => true, 'marketing' => true]])
            ->assertSessionHasErrors('version')
            ->assertCookieMissing(Consent::COOKIE);
    }

    public function test_a_disabled_category_is_neither_asked_about_nor_granted(): void
    {
        $this->answer(['analytics' => true, 'marketing' => true]);
        $this->settings(['disabled_categories' => ['marketing']]);

        $this->assertConsent(true, ['necessary' => true, 'analytics' => true]);
        $this->assertFalse(app(Consent::class)->has('marketing'));
    }

    /** Without the banner nobody can take a yes back, so an earlier one doesn't count meanwhile. */
    public function test_turned_off_it_allows_only_the_required_categories_and_keeps_the_answers(): void
    {
        $this->answer(['analytics' => true, 'marketing' => false]);
        $this->settings(['enabled' => false]);

        $this->get('/')
            ->assertCookieMissing(Consent::COOKIE)
            ->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
                ->where('cookieConsent.enabled', false)
                ->has('cookieConsent.categories', 1)
                ->where('cookieConsent.granted', ['necessary' => true]));
        $this->assertFalse(app(Consent::class)->has('analytics'));

        $this->settings(['enabled' => true]);

        $this->assertConsent(true, ['necessary' => true, 'analytics' => true, 'marketing' => false]);
    }

    /** From a page opened before it was turned off. */
    public function test_turned_off_a_late_answer_does_not_replace_the_kept_one(): void
    {
        Event::fake([ConsentUpdated::class]);
        $this->settings(['enabled' => false]);

        $this->post(route('cookie-consent.store'), ['version' => 1, 'choices' => ['analytics' => false, 'marketing' => false]])
            ->assertRedirect()
            ->assertCookieMissing(Consent::COOKIE);

        Event::assertNotDispatched(ConsentUpdated::class);
    }

    public function test_with_nothing_optional_the_notice_is_accepted_once(): void
    {
        $this->settings(['disabled_categories' => ['analytics', 'marketing']]);
        $this->assertConsent(false, ['necessary' => true]);

        $this->answer([]);

        $this->assertConsent(true, ['necessary' => true]);
    }

    /** Or turning analytics on later would never ask the visitors who already answered. */
    public function test_a_category_added_after_the_answer_asks_again(): void
    {
        $this->settings(['disabled_categories' => ['marketing']]);
        $this->answer(['analytics' => true]);
        $this->settings(['disabled_categories' => []]);

        $this->assertConsent(false, ['necessary' => true, 'analytics' => false, 'marketing' => false]);
    }

    /** Its page in the admin doesn't offer it, but a stored list could name it. */
    public function test_a_required_category_stays_on(): void
    {
        $this->settings(['disabled_categories' => ['necessary']]);

        $this->assertTrue(app(Consent::class)->has('necessary'));
    }

    public function test_the_page_gets_how_the_banner_looks(): void
    {
        $this->settings(['position' => BannerPosition::Bar, 'dark' => true]);

        $this->get('/')->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->where('cookieConsent.position', 'bar')
            ->where('cookieConsent.dark', true));
    }

    public function test_the_answer_lasts_as_long_as_the_settings_say(): void
    {
        $this->settings(['days' => 30]);

        $cookie = $this->post(route('cookie-consent.store'), ['version' => 1, 'choices' => ['analytics' => true, 'marketing' => true]])
            ->getCookie(Consent::COOKIE, false);

        $this->assertEqualsWithDelta(now()->addDays(30)->timestamp, $cookie->getExpiresTime(), 60);
    }

    public function test_an_answer_is_announced_with_only_the_optional_categories(): void
    {
        Event::fake([ConsentUpdated::class]);

        $this->answer(['analytics' => true, 'marketing' => false, 'necessary' => false, 'made-up' => true]);

        Event::assertDispatched(
            ConsentUpdated::class,
            fn (ConsentUpdated $event): bool => $event->choices === ['analytics' => true, 'marketing' => false],
        );
    }

    public function test_an_unknown_category_is_never_granted(): void
    {
        $this->assertFalse(app(Consent::class)->has('made-up'));
        $this->assertTrue(app(Consent::class)->has('necessary'));
    }

    /** @param array<string, mixed> $values */
    private function settings(array $values): void
    {
        app(CookieConsentSettings::class)->fill($values)->save();
    }

    /** @param array<string, bool> $choices */
    private function answer(array $choices): void
    {
        $cookie = $this->post(route('cookie-consent.store'), ['version' => 1, 'choices' => $choices])
            ->assertRedirect()
            ->getCookie(Consent::COOKIE, false);

        $this->assertFalse($cookie->isHttpOnly(), 'The browser reads the answer from this cookie.');
        $this->withUnencryptedCookie($cookie->getName(), $cookie->getValue());
    }

    /** @param array<string, bool> $granted */
    private function assertConsent(bool $answered, array $granted): void
    {
        $this->get('/')->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->where('cookieConsent.answered', $answered)
            ->where('cookieConsent.granted', $granted));
    }
}
