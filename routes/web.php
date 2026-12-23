<?php

use Illuminate\Support\Facades\Route;
use Modules\CookieConsent\Http\Controllers\StoreConsentController;

Route::middleware('web')->group(function (): void {
    Route::post('/cookie-consent', StoreConsentController::class)->name('cookie-consent.store');
});
