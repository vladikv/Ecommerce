/**
 * Page numbers to show: always the first and last, the current one with a neighbour on each side,
 * and "…" for the gaps, e.g. 1 … 4 5 6 … 20.
 */
export const pageItems = (page: number, totalPages: number): Array<number | "…"> => {
    const pages = new Set([1, totalPages, page - 1, page, page + 1]);
    const sorted = [...pages].filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    const items: Array<number | "…"> = [];
    sorted.forEach((p, i) => {
        const prev = sorted[i - 1];
        if (prev !== undefined && p - prev === 2) items.push(prev + 1);
        else if (prev !== undefined && p - prev > 2) items.push("…");
        items.push(p);
    });
    return items;
};
