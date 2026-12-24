<script setup lang="ts">
import { router, usePage } from '@inertiajs/vue3';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { onOutsideChange, sameAnswer, syncConsent } from '../../lib/consent';
import type { CookieConsent } from '../../types';
import CookieBanner from './CookieBanner.vue';
import CookiePreferences from './CookiePreferences.vue';

/**
 * The banner and the preferences on every page, from the `cookieConsent` page prop.
 * Covered by the module's E2E tests, not by stories.
 */
const FRAGMENT = '#cookie-settings';

const page = usePage();
const consent = computed(() => page.props.cookieConsent as CookieConsent);
const optional = computed(() =>
    consent.value.categories.filter((category) => !category.required),
);
const privacyUrl = route().has('privacy') ? route('privacy') : undefined;

// Once mounted: the server renders this too, and has no cookie to read here.
onMounted(() => {
    watch(consent, followCookie, { immediate: true });
    onUnmounted(onOutsideChange(() => followCookie(consent.value)));
});

function followCookie(shown: CookieConsent) {
    const current = syncConsent(shown);

    if (!sameAnswer(shown, current)) {
        router.replaceProp('cookieConsent', current);
    }
}

const open = ref(false);

// Clicks, not `hashchange`: Inertia writes a page's fragment back into the address, and a
// link to the fragment already there changes nothing.
function openFromLink(event: MouseEvent) {
    if ((event.target as Element).closest(`a[href="${FRAGMENT}"]`)) {
        event.preventDefault();
        open.value = true;
    }
}

onMounted(() => {
    open.value = window.location.hash === FRAGMENT;
    document.addEventListener('click', openFromLink);
});
onUnmounted(() => document.removeEventListener('click', openFromLink));

function save(choices: Record<string, boolean>, done?: () => void) {
    router.post(
        route('cookie-consent.store'),
        { version: consent.value.version, choices },
        {
            // Only the answer comes back, onto the page as it is.
            only: ['cookieConsent'],
            preserveScroll: true,
            preserveUrl: true,
            onSuccess: done,
            // The policy changed meanwhile: the banner asks again.
            onError: done,
        },
    );
}

function saveAll(accepted: boolean) {
    save(
        Object.fromEntries(
            optional.value.map((category) => [category.key, accepted]),
        ),
    );
}
</script>

<template>
    <CookieBanner
        v-if="consent.enabled && !consent.answered"
        :position="consent.position"
        :dark="consent.dark"
        :notice="!optional.length"
        :privacy-url="privacyUrl"
        @accept="saveAll(true)"
        @reject="saveAll(false)"
        @preferences="open = true"
    />
    <!-- The key: a new policy version drops choices not yet saved. -->
    <CookiePreferences
        v-if="optional.length"
        :key="consent.version"
        v-model:open="open"
        :categories="consent.categories"
        :granted="consent.granted"
        @save="(choices) => save(choices, () => (open = false))"
    />
</template>
