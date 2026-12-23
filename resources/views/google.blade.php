{{-- Google Consent Mode. An app includes it in its <head>, above the Google tag: Google only
     respects a default that comes first. The answer follows once the page has read the cookie. --}}
<script>
    window.dataLayer = window.dataLayer || [];
    // `arguments` itself: Google ignores a plain array.
    function gtag() { dataLayer.push(arguments); }

    (function (signals) {
        const state = (granted) => Object.fromEntries(
            Object.entries(signals).map(([signal, category]) => [signal, granted[category] === true ? 'granted' : 'denied']),
        );

        gtag('consent', 'default', { ...state({}), wait_for_update: 500 });
        window.addEventListener('cookie-consent:change', (event) => gtag('consent', 'update', state(event.detail)));
    })(@js(config('cookie-consent.google')));
</script>
