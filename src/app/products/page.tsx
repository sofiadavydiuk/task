"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { fetchProducts, type Product } from "../lib/productsApi";

type SortBy = "name" | "price";
type SortDir = "asc" | "desc";

type Params = {
    page: number;
    pageSize: number;
    name: string;
    category: string;
    priceMin: string;
    priceMax: string;
    sortBy: SortBy;
    sortDir: SortDir;
};

export default function ProductsPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const params: Params = {
        page: readNumberParam(searchParams.get("page"), 1),
        pageSize: readNumberParam(searchParams.get("pageSize"), 10),
        name: searchParams.get("name") || "",
        category: searchParams.get("category") || "",
        priceMin: searchParams.get("priceMin") || "",
        priceMax: searchParams.get("priceMax") || "",
        sortBy: (searchParams.get("sortBy") as SortBy) || "name",
        sortDir: (searchParams.get("sortDir") as SortDir) || "asc",
    };

    useEffect(() => {
        let isMounted = true;
        setLoading(true);
        setError("");

        fetchProducts()
            .then((data) => {
                if (!isMounted) return;
                setAllProducts(data || []);
            })
            .catch((err) => {
                console.error(err);
                if (!isMounted) return;
                setError("Błąd podczas pobierania produktów");
            })
            .finally(() => {
                if (!isMounted) return;
                setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const filteredAndSorted = useMemo(() => {
        let items = [...allProducts];
        if (params.name) {
            const lower = params.name.toLowerCase();
            items = items.filter((p) =>
                (p.title || "").toLowerCase().includes(lower),
            );
        }

        if (params.category) {
            items = items.filter(
                (p) =>
                    p.category && String(p.category.id) === String(params.category),
            );
        }

        const min =
            params.priceMin !== "" ? Number(params.priceMin) : Number.NEGATIVE_INFINITY;
        const max =
            params.priceMax !== "" ? Number(params.priceMax) : Number.POSITIVE_INFINITY;

        items = items.filter(
            (p) => Number(p.price) >= min && Number(p.price) <= max,
        );

        items.sort((a, b) => {
            if (params.sortBy === "price") {
                const diff = Number(a.price) - Number(b.price);
                return params.sortDir === "asc" ? diff : -diff;
            }

            const aName = (a.title || "").toLowerCase();
            const bName = (b.title || "").toLowerCase();
            if (aName < bName) return params.sortDir === "asc" ? -1 : 1;
            if (aName > bName) return params.sortDir === "asc" ? 1 : -1;
            return 0;
        });

        return items;
    }, [allProducts, params.name, params.category, params.priceMin, params.priceMax, params.sortBy, params.sortDir]);

    const totalItems = filteredAndSorted.length;
    const totalPages = Math.max(
        1,
        Math.ceil(totalItems / (params.pageSize || 1)),
    );
    const currentPage = Math.min(params.page, totalPages);

    const paginated = useMemo(() => {
        const start = (currentPage - 1) * params.pageSize;
        const end = start + params.pageSize;
        return filteredAndSorted.slice(start, end);
    }, [filteredAndSorted, currentPage, params.pageSize]);

    const categoriesOptions = useMemo(() => {
        const map = new Map<string, string>();
        allProducts.forEach((p) => {
            if (p.category && p.category.id != null) {
                map.set(String(p.category.id), p.category.name || `Kategoria ${p.category.id}`);
            }
        });

        const list = [{ value: "", label: "Wszystkie" }];
        map.forEach((label, value) => {
            list.push({ value, label });
        });
        return list;
    }, [allProducts]);

    function updateParams(next: Partial<Params>) {
        const current = new URLSearchParams(searchParams.toString());

        const merged: Record<string, string> = {
            page: String(next.page ?? params.page),
            pageSize: String(next.pageSize ?? params.pageSize),
            name: next.name ?? params.name,
            category: next.category ?? params.category,
            priceMin: next.priceMin ?? params.priceMin,
            priceMax: next.priceMax ?? params.priceMax,
            sortBy: next.sortBy ?? params.sortBy,
            sortDir: next.sortDir ?? params.sortDir,
        };

        Object.entries(merged).forEach(([key, value]) => {
            if (!value) {
                current.delete(key);
            } else {
                current.set(key, value);
            }
        });

        const query = current.toString();
        const url = query ? `${pathname}?${query}` : pathname;
        router.push(url);
    }

    function handleFilterInputChange(
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) {
        const { name, value } = e.target;
        updateParams({ [name]: value, page: 1 } as Partial<Params>);
    }

    function handlePageChange(nextPage: number) {
        if (nextPage < 1 || nextPage > totalPages) return;
        updateParams({ page: nextPage });
    }

    function handlePageSizeChange(e: React.ChangeEvent<HTMLSelectElement>) {
        const value = Number(e.target.value);
        updateParams({ pageSize: value, page: 1 });
    }

    if (loading && allProducts.length === 0) {
        return <div style={{ padding: 20 }}>Ładowanie produktów...</div>;
    }

    if (error) {
        return (
            <div style={{ padding: 20, color: "red" }}>
                {error}
            </div>
        );
    }

    return (
        <main style={{ padding: 20, maxWidth: 1000, margin: "0 auto" }}>
            <h1 style={{ marginBottom: 16 }}>Produkty</h1>

            <div
                style={{
                    marginBottom: 16,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                }}
            >
                <div>
                    <label>
                        Nazwa:
                        <input
                            name="name"
                            type="text"
                            value={params.name}
                            onChange={handleFilterInputChange}
                            style={{ marginLeft: 4 }}
                        />
                    </label>
                </div>

                <div>
                    <label>
                        Kategoria:
                        <select
                            name="category"
                            value={params.category}
                            onChange={handleFilterInputChange}
                            style={{ marginLeft: 4 }}
                        >
                            {categoriesOptions.map((c) => (
                                <option key={c.value} value={c.value}>
                                    {c.label}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>

                <div>
                    <label>
                        Cena od:
                        <input
                            name="priceMin"
                            type="number"
                            value={params.priceMin}
                            onChange={handleFilterInputChange}
                            style={{ marginLeft: 4, width: 80 }}
                        />
                    </label>
                </div>

                <div>
                    <label>
                        Cena do:
                        <input
                            name="priceMax"
                            type="number"
                            value={params.priceMax}
                            onChange={handleFilterInputChange}
                            style={{ marginLeft: 4, width: 80 }}
                        />
                    </label>
                </div>

                <div>
                    <label>
                        Sortuj po:
                        <select
                            name="sortBy"
                            value={params.sortBy}
                            onChange={handleFilterInputChange}
                            style={{ marginLeft: 4 }}
                        >
                            <option value="name">Nazwa</option>
                            <option value="price">Cena</option>
                        </select>
                    </label>
                </div>

                <div>
                    <label>
                        Kierunek:
                        <select
                            name="sortDir"
                            value={params.sortDir}
                            onChange={handleFilterInputChange}
                            style={{ marginLeft: 4 }}
                        >
                            <option value="asc">Rosnąco</option>
                            <option value="desc">Malejąco</option>
                        </select>
                    </label>
                </div>
            </div>

            <div style={{ marginBottom: 8 }}>
                Razem: {totalItems} produktów, strona {currentPage} / {totalPages}
            </div>

            <table
                style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    marginBottom: 12,
                }}
            >
                <thead>
                <tr>
                    <th style={thStyle}>ID</th>
                    <th style={thStyle}>Nazwa</th>
                    <th style={thStyle}>Cena</th>
                    <th style={thStyle}>Kategoria</th>
                </tr>
                </thead>
                <tbody>
                {paginated.map((p) => (
                    <tr key={p.id}>
                        <td style={tdStyle}>{p.id}</td>
                        <td style={tdStyle}>{p.title}</td>
                        <td style={tdStyle}>{p.price} $</td>
                        <td style={tdStyle}>{p.category ? p.category.name : "-"}</td>
                    </tr>
                ))}
                {paginated.length === 0 && (
                    <tr>
                        <td colSpan={4} style={tdStyle}>
                            Brak wyników.
                        </td>
                    </tr>
                )}
                </tbody>
            </table>

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button onClick={() => handlePageChange(currentPage - 1)}>
                    Poprzednia
                </button>
                <span>
          Strona {currentPage} z {totalPages}
        </span>
                <button onClick={() => handlePageChange(currentPage + 1)}>
                    Następna
                </button>

                <span style={{ marginLeft: 16 }}>Na stronę:</span>
                <select value={params.pageSize} onChange={handlePageSizeChange}>
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                </select>
            </div>
        </main>
    );
}

function readNumberParam(value: string | null, fallback: number): number {
    if (!value) return fallback;
    const n = Number(value);
    if (Number.isNaN(n) || n <= 0) return fallback;
    return n;
}

const thStyle: React.CSSProperties = {
    borderBottom: "1px solid #ccc",
    textAlign: "left",
    padding: "6px 8px",
};

const tdStyle: React.CSSProperties = {
    borderBottom: "1px solid #eee",
    padding: "6px 8px",
};