/** One page of a list, as the backend's PageDTO returns it. `page` is 0-based. */
export interface IPage<T> {
    items: T[];
    page: number;
    size: number;
    totalItems: number;
    totalPages: number;
}
