<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { onMounted, onUnmounted, useTemplateRef } from 'vue';
import { raiseCorners } from '../../lib/corners';
import type { BannerPosition } from '../../lib/slots';

const { position = 'bottom-left' } = defineProps<{
    /** Where it sits. A corner comes from core's slot; `bar` spans the bottom by itself. */
    position?: BannerPosition;
    /** Dark on a light page too. */
    dark?: boolean;
    /** The app has no optional cookies: only tell, and take one Accept. */
    notice?: boolean;
    /** The privacy policy's address. Without one, no link shows. */
    privacyUrl?: string;
}>();

defineEmits<{
    /** Agrees to every category. */
    accept: [];
    /** Agrees to the required categories only. */
    reject: [];
    /** Asks to choose category by category. */
    preferences: [];
}>();

const banner = useTemplateRef('banner');

onMounted(() => {
    if (position === 'bar') {
        onUnmounted(raiseCorners(banner.value!));
    }
});
</script>

<template>
    <!-- On a page with the sidebar, the bottom-left corner sits above the user menu, so a signed-in visitor can still log out. `fixed`, because a margin would leave the corner's box over the menu. -->
    <section
        ref="banner"
        class="bg-popover text-popover-foreground animate-in fade-in shadow-lg duration-300 motion-reduce:animate-none"
        :class="[
            dark && 'dark',
            position === 'bar'
                ? 'slide-in-from-bottom-5 fixed inset-x-0 bottom-0 z-50 border-t'
                : [
                      'w-[min(24rem,calc(100vw-3rem))] rounded-xl border',
                      position.startsWith('top')
                          ? 'slide-in-from-top-5'
                          : 'slide-in-from-bottom-5',
                      position === 'bottom-left' &&
                          '[body:has([data-slot=sidebar-footer])_&]:fixed [body:has([data-slot=sidebar-footer])_&]:bottom-18 [body:has([data-slot=sidebar-footer])_&]:left-6',
                  ],
        ]"
        data-testid="cookie-banner"
        :aria-label="$t('Cookie consent')"
    >
        <!-- In the bar, the navbar's container. -->
        <div
            class="flex flex-col gap-4 p-4"
            :class="
                position === 'bar' &&
                'mx-auto max-w-7xl px-6 md:flex-row md:items-center md:justify-between'
            "
        >
            <p class="text-sm">
                {{
                    notice
                        ? $t(
                              'This site only uses the cookies it needs to work.',
                          )
                        : $t(
                              'We use cookies to run this site. With your permission, we also use optional ones.',
                          )
                }}
                <a
                    v-if="privacyUrl"
                    :href="privacyUrl"
                    class="underline underline-offset-4"
                >
                    {{ $t('Privacy policy') }}
                </a>
            </p>
            <!-- Reject looks like Accept on purpose: saying no must be as easy as saying yes. -->
            <div
                class="grid shrink-0 gap-2"
                :class="[
                    !notice && 'grid-cols-2',
                    position === 'bar' && 'md:flex',
                ]"
            >
                <Button
                    v-if="!notice"
                    data-testid="cookie-reject"
                    @click="$emit('reject')"
                >
                    {{ $t('Reject all') }}
                </Button>
                <Button data-testid="cookie-accept" @click="$emit('accept')">
                    {{ notice ? $t('Accept') : $t('Accept all') }}
                </Button>
                <Button
                    v-if="!notice"
                    variant="ghost"
                    class="col-span-2"
                    data-testid="cookie-preferences"
                    @click="$emit('preferences')"
                >
                    {{ $t('Preferences') }}
                </Button>
            </div>
        </div>
    </section>
</template>
