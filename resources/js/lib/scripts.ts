/**
 * Scripts an app marked to wait for consent: `type="text/plain"`, which a browser never runs,
 * and `data-cookie-category` with one or more categories, any of which allows it.
 */
const MARKED = 'script[type="text/plain"][data-cookie-category]';

/** The categories of each script that ran since the page loaded. */
const ran: string[][] = [];
let granted: Record<string, boolean> = {};
let loading = false;

const allowed = (categories: string[]) =>
    categories.some((category) => granted[category] === true);

/** Runs the marked scripts that are allowed now. Reloads the page when one that ran no longer is. */
export function runScripts(now: Record<string, boolean>): void {
    granted = now;

    // A script can't be unloaded. After the reload it stays blocked.
    if (ran.some((categories) => !allowed(categories))) {
        window.location.reload();
    } else if (!loading) {
        runInOrder();
    }
}

/** As a browser would: what follows a script with a `src` waits for it, unless that is `async`. */
function runInOrder(): void {
    for (const marked of document.querySelectorAll<HTMLScriptElement>(MARKED)) {
        const categories = marked.dataset.cookieCategory!.split(' ');

        if (!allowed(categories)) {
            continue;
        }

        // A copy: changing the type of a script already in the page doesn't run it.
        const script = document.createElement('script');
        for (const { name, value } of marked.attributes) {
            if (name !== 'type') {
                script.setAttribute(name, value);
            }
        }
        // For a content security policy: the attribute itself reads as empty.
        script.nonce = marked.nonce;
        script.text = marked.text;
        ran.push(categories);

        if (script.src && !script.hasAttribute('async')) {
            loading = true;
            const proceed = () => {
                loading = false;
                runInOrder();
            };
            script.addEventListener('load', proceed);
            // An ad blocker, most likely. The others still run.
            script.addEventListener('error', proceed);
            marked.replaceWith(script);

            return;
        }

        marked.replaceWith(script);
    }
}
