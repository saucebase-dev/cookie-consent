import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldLabel,
} from '@/components/ui/field';
import { useT } from '@saucebase/react/i18n';
import { useState } from 'react';
import type { CookieCategory } from '../../types';

type Props = {
    /** Whether the dialog is open. */
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** What the visitor can agree to. Required ones show checked and can't be changed. */
    categories: CookieCategory[];
    /** The current answer, by category key. */
    granted: Record<string, boolean>;
    /** Save, with every category. Whoever shows the dialog stores it and closes the dialog. */
    onSave?: (choices: Record<string, boolean>) => void;
};

/** The visitor's choice, category by category. */
export function CookiePreferences({ open, onOpenChange, ...form }: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
                data-testid="cookie-dialog"
            >
                {/* Mounted with the dialog, so each opening starts from the saved answer. */}
                <Choices {...form} />
            </DialogContent>
        </Dialog>
    );
}

function Choices({
    categories,
    granted,
    onSave,
}: Omit<Props, 'open' | 'onOpenChange'>) {
    const t = useT();
    const [choices, setChoices] = useState(granted);

    return (
        <>
            <DialogHeader>
                <DialogTitle>{t('Cookie settings')}</DialogTitle>
                <DialogDescription>
                    {t(
                        'Choose which cookies we may use. You can change this at any time.',
                    )}
                </DialogDescription>
            </DialogHeader>
            {categories.map(({ key, label, description, required }) => (
                <Field key={key} orientation="horizontal">
                    <Checkbox
                        id={`cookie-${key}`}
                        checked={choices[key]}
                        onCheckedChange={(checked) =>
                            setChoices({ ...choices, [key]: checked === true })
                        }
                        disabled={required}
                        aria-describedby={`cookie-${key}-description`}
                        data-testid={`cookie-category-${key}`}
                    />
                    <FieldContent>
                        <FieldLabel htmlFor={`cookie-${key}`}>
                            {label}
                        </FieldLabel>
                        <FieldDescription id={`cookie-${key}-description`}>
                            {description}
                        </FieldDescription>
                    </FieldContent>
                </Field>
            ))}
            <DialogFooter>
                <Button
                    data-testid="cookie-save"
                    onClick={() => onSave?.(choices)}
                >
                    {t('Save choices')}
                </Button>
            </DialogFooter>
        </>
    );
}
