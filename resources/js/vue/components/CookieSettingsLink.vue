<script setup lang="ts">
import { usePage } from '@inertiajs/vue3';
import { computed } from 'vue';

const page = usePage();
const hasChoice = computed(() =>
    page.props.cookieConsent?.categories.some(({ required }) => !required),
);
</script>

<template>
    <!-- A plain anchor: `CookieConsentSlot` opens the preferences on this fragment. -->
    <a
        v-if="hasChoice"
        href="#cookie-settings"
        class="hover:text-foreground"
        data-testid="cookie-settings-link"
    >
        {{ $t('Cookie settings') }}
    </a>
</template>
