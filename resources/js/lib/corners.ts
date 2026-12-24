/**
 * Moves the window's bottom corners above the bar while it shows, so a bubble there never
 * covers its buttons. Core's corners read the variable. The height is measured: the text wraps
 * on a narrow screen. Returns what undoes it.
 */
export function raiseCorners(bar: HTMLElement): () => void {
    const { style } = document.documentElement;
    const observer = new ResizeObserver(() =>
        style.setProperty('--corner-inset-bottom', `${bar.offsetHeight}px`),
    );
    observer.observe(bar);

    return () => {
        observer.disconnect();
        style.removeProperty('--corner-inset-bottom');
    };
}
