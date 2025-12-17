export type ProductCategory = {
    id: number;
    name: string;
};

export type Product = {
    id: number;
    title: string;
    price: number;
    category?: ProductCategory;
};

const BASE_URL = "https://api.escuelajs.co/api/v1/products";

export async function fetchProducts(): Promise<Product[]> {
    const res = await fetch(BASE_URL);

    if (!res.ok) {
        throw new Error("Nie udało się pobrać produktów");
    }

    const data = (await res.json()) as Product[];
    return data;
}