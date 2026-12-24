<?php

namespace Modules\CookieConsent\Filament\Pages;

use BackedEnum;
use Filament\Actions\Action;
use Filament\Forms\Components\CheckboxList;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Notifications\Notification;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Collection;
use Modules\CookieConsent\Consent;
use Modules\CookieConsent\Enums\BannerPosition;
use Modules\CookieConsent\Settings\CookieConsentSettings as Settings;
use Saucebase\Core\Filament\Pages\SettingsPage;

class CookieConsentSettings extends SettingsPage
{
    /** Settings' bottom: 95 Newsletter, 97 Cookie consent, 100 Coming Soon. */
    protected static ?int $navigationSort = 97;

    protected static string $settings = Settings::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedShieldCheck;

    public static function getNavigationLabel(): string
    {
        return __('Cookie consent');
    }

    public function getTitle(): string
    {
        return __('Cookie consent');
    }

    public function form(Schema $schema): Schema
    {
        $optional = $this->optional();

        return $schema->columns(1)->components([
            Toggle::make('enabled')
                ->label(__('Show the cookie banner'))
                ->helperText(__('While it is off, nobody is asked and only necessary cookies are allowed. Answers already given count again once it is back on.')),
            CheckboxList::make('categories')
                ->extraAttributes(['data-testid' => 'admin-cookie-categories'])
                ->label(__('Ask visitors about'))
                ->helperText(__('Leave out what your site does not use. With none, the banner is a notice with one Accept button.'))
                ->options($optional->map(fn (array $category): string => __($category['label'])))
                ->descriptions($optional->map(fn (array $category): string => __($category['description'])))
                ->visible($optional->isNotEmpty()),
            Select::make('position')
                ->label(__('Banner position'))
                ->options(BannerPosition::class)
                ->selectablePlaceholder(false)
                ->required(),
            Toggle::make('dark')
                ->label(__('Always dark'))
                ->helperText(__('A dark banner on a light page, so it stands out. On a dark page it is dark either way.')),
            TextInput::make('days')
                ->label(__('Days before asking again'))
                ->helperText(__('How long an answer lasts. Applies to new answers.'))
                ->integer()
                ->minValue(1)
                // Browsers keep no cookie longer.
                ->maxValue(400)
                ->required(),
        ]);
    }

    /**
     * Stored as the categories turned off, shown as the ones turned on.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeFill(array $data): array
    {
        return [...$data, 'categories' => $this->allBut($data['disabled_categories'])];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    protected function mutateFormDataBeforeSave(array $data): array
    {
        $data['disabled_categories'] = $this->allBut($data['categories'] ?? []);
        unset($data['categories']);

        return $data;
    }

    public function getSaveFormAction(): Action
    {
        return parent::getSaveFormAction()->extraAttributes(['data-testid' => 'admin-cookie-save']);
    }

    /** @return array<Action> */
    protected function getHeaderActions(): array
    {
        return [
            Action::make('ask_again')
                ->label(__('Ask everyone again'))
                ->color('gray')
                ->extraAttributes(['data-testid' => 'admin-cookie-ask-again'])
                ->requiresConfirmation()
                ->modalSubmitAction(fn (Action $action): Action => $action->extraAttributes(['data-testid' => 'admin-cookie-ask-again-confirm']))
                ->modalDescription(__('For when your cookie policy changes. Every visitor sees the banner again, and optional cookies stay off until they answer.'))
                ->action(function (Settings $settings): void {
                    $settings->version++;
                    $settings->save();

                    Notification::make()->title(__('Every visitor will be asked again'))->success()->send();
                }),
        ];
    }

    /** @return Collection<string, array<string, mixed>> */
    private function optional(): Collection
    {
        return Consent::configured()->reject(fn (array $category): bool => $category['required'] ?? false);
    }

    /**
     * @param  array<int, string>  $keys
     * @return list<string>
     */
    private function allBut(array $keys): array
    {
        return $this->optional()->keys()->diff($keys)->values()->all();
    }
}
