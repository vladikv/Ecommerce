/** ?sort= values the backend accepts (ProductSort); "newest" is the default and stays out of the URL. */
export const SORT_OPTIONS = [
    {value: "newest", label: "Newest"},
    {value: "price_asc", label: "Price: low to high"},
    {value: "price_desc", label: "Price: high to low"},
    {value: "name", label: "Name: A to Z"},
];
