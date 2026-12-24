<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogScrollContent,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldLabel,
} from '@/components/ui/field';
import { ref, watch } from 'vue';
import type { CookieCategory } from '../../types';

const props = defineProps<{
    /** What the visitor can agree to. Required ones show checked and can't be changed. */
    categories: CookieCategory[];
    /** The current answer, by category key. */
    granted: Record<string, boolean>;
}>();

/** Whether the dialog is open. */
const open = defineModel<boolean>('open', { default: false });

defineEmits<{
    /** Save, with every category. Whoever shows the dialog stores it and closes the dialog. */
    save: [choices: Record<string, boolean>];
}>();

// Each opening starts from the saved answer.
const choices = ref<Record<string, boolean>>({});
watch(open, () => (choices.value = { ...props.granted }), { immediate: true });
</script>

<template>
    <Dialog v-model:open="open">
        <DialogScrollContent data-testid="cookie-dialog">
            <DialogHeader>
                <DialogTitle>{{ $t('Cookie settings') }}</DialogTitle>
                <DialogDescription>
                    {{
                        $t(
                            'Choose which cookies we may use. You can change this at any time.',
                        )
                    }}
                </DialogDescription>
            </DialogHeader>
            <Field
                v-for="category in categories"
                :key="category.key"
                orientation="horizontal"
            >
                <Checkbox
                    :id="`cookie-${category.key}`"
                    v-model="choices[category.key]"
                    :disabled="category.required"
                    :aria-describedby="`cookie-${category.key}-description`"
                    :data-testid="`cookie-category-${category.key}`"
                />
                <FieldContent>
                    <FieldLabel :for="`cookie-${category.key}`">
                        {{ category.label }}
                    </FieldLabel>
                    <FieldDescription
                        :id="`cookie-${category.key}-description`"
                    >
                        {{ category.description }}
                    </FieldDescription>
                </FieldContent>
            </Field>
            <DialogFooter>
                <Button
                    data-testid="cookie-save"
                    @click="$emit('save', { ...choices })"
                >
                    {{ $t('Save choices') }}
                </Button>
            </DialogFooter>
        </DialogScrollContent>
    </Dialog>
</template>
