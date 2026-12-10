'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { apiFetch, formatINR } from '@/lib/api';
import { prepareImageForUpload } from '@/lib/imageUpload';
import { notifyStorefrontSettingsUpdated } from '@/lib/storefrontSync';
import { Category, Product } from '@/types';
import { useAdminToast } from './AdminToastContext';
import { AdminPagination } from './AdminPagination';

interface VariantForm {
  _id?: string;
  label: string;
  weightGrams: number;
  piecesCount?: number;
  sku: string;
  price: number;
  discountPrice?: number;
  stock: number;
  isDefault: boolean;
}

interface SpecForm {
  label: string;
  value: string;
}

interface FaqForm {
  question: string;
  answer: string;
}

interface ImageForm {
  url: string;
  alt: string;
  isPrimary: boolean;
}

const createEmptyForm = (categoryId: string) => ({
  name: '',
  slug: '',
  flavour: 'vanilla' as 'mango' | 'vanilla' | 'rose' | 'assorted',
  shortDescription: '',
  description: '',
  category: categoryId,
  chocolateType: 'dark' as 'dark' | 'milk' | 'white' | 'ruby' | 'assorted',
  dateVariety: 'Royal Medjool',
  cacaoPercentage: 70,
  shelfLifeDays: 45,
  basePrice: 1290,
  discountPrice: 1150,
  ingredientsText: 'Royal Medjool Dates, Chocolate Couverture, Roasted Almonds',
  allergensText: 'Tree Nuts (Almonds)',
  highlightsText: 'Small-Batch Crafted, Hand-Pitted Dates, Signature Presentation Box',
  isFeatured: true,
  isBestSeller: false,
  status: 'published' as 'draft' | 'published',
  seoTitle: '',
  seoDescription: '',
  seoKeywordsText: '',
  specifications: [
    { label: 'Flavour Profile', value: '' },
    { label: 'Date Origin', value: 'Whole Pitted Royal Medjool' },
    { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
  ] as SpecForm[],
  faqs: [
    {
      question: 'How should I store Dark Power Chocolate Dates?',
      answer: 'Store in a cool, dry place between 16°C and 20°C away from direct sunlight.',
    },
  ] as FaqForm[],
  images: [
    { url: '/images/products/darkpower-vanilla-box.jpg', alt: '', isPrimary: true },
  ] as ImageForm[],
  variants: [
    {
      label: '360g Signature Box (16 Pcs)',
      weightGrams: 360,
      piecesCount: 16,
      sku: `DP-${Math.floor(10000 + Math.random() * 90000)}`,
      price: 1290,
      discountPrice: 1150,
      stock: 40,
      isDefault: true,
    },
  ] as VariantForm[],
});

export function AdminProductsTab() {
  const { showToast } = useAdminToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [categorySaving, setCategorySaving] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const [form, setForm] = useState(() => createEmptyForm(''));

  const loadData = useCallback(async () => {
    try {
      const [prods, cats] = await Promise.all([
        apiFetch<Product[]>(`/admin/products?search=${encodeURIComponent(search)}`, { isAdmin: true }),
        apiFetch<Category[]>('/admin/categories', { isAdmin: true }),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load products and collections.', 'error');
    }
  }, [search, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const pageCount = Math.max(1, Math.ceil(products.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedProducts = products.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openCreateModal = () => {
    setEditingId(null);
    setUploadError('');
    setForm(createEmptyForm(categories[0]?._id || ''));
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p._id);
    setUploadError('');
    setForm({
      name: p.name,
      slug: p.slug,
      flavour: p.flavour || 'vanilla',
      shortDescription: p.shortDescription,
      description: p.description,
      category: typeof p.category === 'object' ? p.category._id : p.category,
      chocolateType: p.chocolateType,
      dateVariety: p.dateVariety || 'Royal Medjool',
      cacaoPercentage: p.cacaoPercentage ?? 70,
      shelfLifeDays: p.shelfLifeDays ?? 45,
      basePrice: p.basePrice,
      discountPrice: p.discountPrice || 0,
      ingredientsText: (p.ingredients || []).join(', '),
      allergensText: (p.allergens || []).join(', '),
      highlightsText: (p.highlights || []).join(', '),
      isFeatured: p.isFeatured,
      isBestSeller: p.isBestSeller,
      status: p.status,
      seoTitle: p.seo?.title || '',
      seoDescription: p.seo?.description || '',
      seoKeywordsText: (p.seo?.keywords || []).join(', '),
      specifications: p.specifications?.length
        ? p.specifications
        : [{ label: 'Date Origin', value: p.dateVariety || 'Royal Medjool' }],
      faqs: p.faqs?.length ? p.faqs : [],
      images: (() => {
        const list = p.images?.length
          ? p.images.map((img) => ({
              url: img.url || '',
              alt: img.alt || '',
              isPrimary: Boolean(img.isPrimary),
            }))
          : [{ url: '/images/products/darkpower-vanilla-box.jpg', alt: p.name, isPrimary: true }];
        const primaryIdx = list.findIndex((img) => img.isPrimary);
        const resolvedIdx = primaryIdx >= 0 ? primaryIdx : 0;
        return list.map((img, idx) => ({ ...img, isPrimary: idx === resolvedIdx }));
      })(),
      variants: (p.variants || []).map((v) => ({
        _id: v._id,
        label: v.label,
        weightGrams: v.weightGrams,
        piecesCount: v.piecesCount,
        sku: v.sku,
        price: v.price,
        discountPrice: v.discountPrice,
        stock: v.stock,
        isDefault: v.isDefault,
      })),
    });
    setModalOpen(true);
  };

  const handleRowImageUpload = async (
    rowIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploadingIndex(rowIndex);
    setUploadError('');
    try {
      const fd = new FormData();
      const preparedFile = await prepareImageForUpload(files[0]);
      fd.append('images', preparedFile);
      const uploaded = await apiFetch<Array<{ url: string }>>('/admin/upload', {
        method: 'POST',
        body: fd,
        isAdmin: true,
      });
      const uploadedUrl = uploaded[0]?.url;
      if (!uploadedUrl) {
        throw new Error('Upload succeeded but no image URL was returned.');
      }
      setForm((prev) => ({
        ...prev,
        images: prev.images.map((img, idx) =>
          idx === rowIndex
            ? {
                ...img,
                url: uploadedUrl,
                alt: img.alt.trim() ? img.alt : prev.name || 'Dark Power Chocolate Dates',
              }
            : img
        ),
      }));
      showToast('Photo uploaded to image slot.', 'success');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed. Please try again.');
    } finally {
      setUploadingIndex(null);
      e.target.value = '';
    }
  };

  const setPrimaryImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({ ...img, isPrimary: i === index })),
    }));
  };

  const updateImageField = (index: number, field: 'url' | 'alt', value: string) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, idx) => (idx === index ? { ...img, [field]: value } : img)),
    }));
  };

  const removeImageRow = (index: number) => {
    setForm((prev) => {
      const remaining = prev.images.filter((_, idx) => idx !== index);
      if (remaining.length === 0) return prev;
      const hasPrimary = remaining.some((img) => img.isPrimary);
      return {
        ...prev,
        images: hasPrimary
          ? remaining
          : remaining.map((img, idx) => ({ ...img, isPrimary: idx === 0 })),
      };
    });
  };

  const updateProductBasePrice = (value: number) => {
    setForm((prev) => {
      const defaultIndex = prev.variants.findIndex((variant) => variant.isDefault);
      return {
        ...prev,
        basePrice: value,
        variants: prev.variants.map((variant, index) =>
          index === defaultIndex ? { ...variant, price: value } : variant
        ),
      };
    });
  };

  const updateProductDiscountPrice = (value: number) => {
    setForm((prev) => {
      const defaultIndex = prev.variants.findIndex((variant) => variant.isDefault);
      return {
        ...prev,
        discountPrice: value,
        variants: prev.variants.map((variant, index) =>
          index === defaultIndex
            ? { ...variant, discountPrice: value > 0 ? value : undefined }
            : variant
        ),
      };
    });
  };

  const updateVariant = (index: number, changes: Partial<VariantForm>) => {
    setForm((prev) => {
      const variants = prev.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, ...changes } : variant
      );
      const updatedVariant = variants[index];
      if (!updatedVariant?.isDefault) return { ...prev, variants };

      return {
        ...prev,
        variants,
        basePrice: changes.price === undefined ? prev.basePrice : Number(changes.price),
        discountPrice:
          changes.discountPrice === undefined
            ? prev.discountPrice
            : Number(changes.discountPrice) || 0,
      };
    });
  };

  const setDefaultVariant = (index: number) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => ({ ...v, isDefault: i === index })),
      basePrice: prev.variants[index]?.price ?? prev.basePrice,
      discountPrice: prev.variants[index]?.discountPrice ?? 0,
    }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const rawImages = form.images
        .map((img) => ({
          url: img.url.trim(),
          alt: img.alt.trim(),
          isPrimary: Boolean(img.isPrimary),
        }))
        .filter((img) => img.url.length > 0);
      const primaryIdx = rawImages.findIndex((i) => i.isPrimary);
      const resolvedPrimaryIdx = primaryIdx >= 0 ? primaryIdx : 0;
      const cleanImages = rawImages.map((img, idx) => ({
        ...img,
        isPrimary: idx === resolvedPrimaryIdx,
      }));

      const cleanVariants = form.variants.map((v, idx) => ({
        ...v,
        weightGrams: Number(v.weightGrams) || 180,
        piecesCount: v.piecesCount ? Number(v.piecesCount) : undefined,
        price: Number(v.price) || Number(form.basePrice),
        discountPrice: v.discountPrice ? Number(v.discountPrice) : undefined,
        stock: Number(v.stock) || 0,
        isDefault: v.isDefault ?? idx === 0,
      }));
      if (cleanVariants.length > 0 && !cleanVariants.some((v) => v.isDefault)) {
        cleanVariants[0].isDefault = true;
      }

      const defaultVariant = cleanVariants.find((variant) => variant.isDefault) || cleanVariants[0];

      const splitList = (val: string) =>
        val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        flavour: form.flavour,
        shortDescription: form.shortDescription,
        description: form.description,
        category: form.category,
        chocolateType: form.chocolateType,
        dateVariety: form.dateVariety || 'Royal Medjool',
        cacaoPercentage: form.cacaoPercentage ? Number(form.cacaoPercentage) : undefined,
        shelfLifeDays: Number(form.shelfLifeDays) || 45,
        basePrice: defaultVariant?.price ?? Number(form.basePrice),
        discountPrice: defaultVariant?.discountPrice || undefined,
        ingredients: splitList(form.ingredientsText),
        allergens: splitList(form.allergensText),
        highlights: splitList(form.highlightsText),
        specifications: form.specifications.filter((s) => s.label.trim() && s.value.trim()),
        faqs: form.faqs.filter((f) => f.question.trim() && f.answer.trim()),
        isFeatured: form.isFeatured,
        isBestSeller: form.isBestSeller,
        status: form.status,
        seo: {
          title: form.seoTitle || undefined,
          description: form.seoDescription || undefined,
          keywords: splitList(form.seoKeywordsText),
        },
        images: cleanImages,
        variants: cleanVariants,
      };

      if (editingId) {
        await apiFetch(`/admin/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
          isAdmin: true,
        });
      } else {
        await apiFetch('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
          isAdmin: true,
        });
      }
      setModalOpen(false);
      await loadData();
      notifyStorefrontSettingsUpdated();
      showToast(editingId ? 'Product changes saved live.' : 'Product created and published.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product permanently?')) return;
    setDeletingId(id);
    try {
      await apiFetch(`/admin/products/${id}`, { method: 'DELETE', isAdmin: true });
      await loadData();
      notifyStorefrontSettingsUpdated();
      showToast('Product deleted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete product.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setCategorySaving(true);
    try {
      await apiFetch('/admin/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: catName.trim(),
          description: catDesc,
          image: '/images/products/darkpower-vanilla-box.jpg',
          isActive: true,
        }),
        isAdmin: true,
      });
      setCatName('');
      setCatDesc('');
      await loadData();
      notifyStorefrontSettingsUpdated();
      showToast('Collection added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add collection.', 'error');
    } finally {
      setCategorySaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#472807]">Products & Inventory</h1>
          <p className="text-xs text-[#946B4A] mt-1">
            Add or edit product details, images, packaging sizes, SKUs, stock, specifications, FAQs, and SEO
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm font-semibold tracking-wide hover:bg-[#472807]"
        >
          <Plus className="w-4 h-4" /> Add New Product
        </button>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search catalog by product name..."
        className="w-full max-w-md px-4 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm"
      />

      {/* Products Mobile Card View */}
      <div className="md:hidden space-y-3">
        {pagedProducts.map((p) => {
          const totalStock = (p.variants || []).reduce((s, v) => s + v.stock, 0);
          const catLabel = typeof p.category === 'object' ? p.category.name : '—';
          const thumb =
            p.images?.find((i) => i.isPrimary)?.url ||
            p.images?.[0]?.url ||
            '/images/products/darkpower-vanilla-box.jpg';
          return (
            <div
              key={`mob-${p._id}`}
              className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <img
                  src={thumb}
                  alt={p.name}
                  className="w-14 h-16 object-cover rounded-xl border border-[#E3BE9E] bg-[#FFDEC1] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm text-[#472807] leading-snug">{p.name}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full uppercase tracking-wider text-[10px] shrink-0 ${
                        p.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#946B4A] capitalize mt-0.5">
                    {p.flavour || 'Signature'} • {catLabel}
                  </p>
                  <p className="text-xs font-semibold text-[#472807] mt-1">
                    {formatINR(p.discountPrice || p.basePrice)}{' '}
                    <span className="font-normal text-[#946B4A]">
                      • {totalStock} units ({p.variants?.length || 0} sizes)
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#FFDEC1]">
                <button
                  type="button"
                  onClick={() => openEditModal(p)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] px-3.5 py-1.5 text-xs font-semibold text-[#472807]"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteProduct(p._id)}
                  disabled={deletingId === p._id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#7A2326]/30 px-3.5 py-1.5 text-xs font-semibold text-[#7A2326] disabled:cursor-wait disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {deletingId === p._id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Products Table */}
      <div className="hidden md:block bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-[#FFDEC1] border-b border-[#E3BE9E] uppercase tracking-wider text-[#946B4A]">
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Flavour</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Price</th>
              <th className="p-3.5">Stock (All Sizes)</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#FFDEC1]">
            {pagedProducts.map((p) => {
              const totalStock = (p.variants || []).reduce((s, v) => s + v.stock, 0);
              const catLabel = typeof p.category === 'object' ? p.category.name : '—';
              const thumb =
                p.images?.find((i) => i.isPrimary)?.url ||
                p.images?.[0]?.url ||
                '/images/products/darkpower-vanilla-box.jpg';
              return (
                <tr key={p._id}>
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={thumb}
                        alt={p.name}
                        className="w-11 h-12 object-cover rounded-lg border border-[#E3BE9E] bg-[#FFDEC1] shrink-0"
                      />
                      <div>
                        <p className="font-medium text-sm text-[#472807]">{p.name}</p>
                        <p className="text-[11px] text-[#946B4A]">/products/{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5 capitalize">{p.flavour || '—'}</td>
                  <td className="p-3.5 text-[#946B4A]">{catLabel}</td>
                  <td className="p-3.5">
                    <span className="font-semibold text-[#472807]">
                      {formatINR(p.discountPrice || p.basePrice)}
                    </span>
                  </td>
                  <td className="p-3.5">
                    {totalStock} units ({p.variants?.length || 0} sizes)
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full uppercase tracking-wider text-[10px] ${
                        p.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="p-1.5 text-[#472807] hover:text-[#946B4A]"
                      aria-label="Edit product"
                    >
                      <Edit2 className="w-4 h-4 inline" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p._id)}
                      disabled={deletingId === p._id}
                      className="p-1.5 text-red-700 hover:text-red-900 disabled:cursor-wait disabled:opacity-50"
                      aria-label="Delete product"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <AdminPagination
        page={safePage}
        pageCount={pageCount}
        totalItems={products.length}
        pageSize={pageSize}
        onPageChange={setPage}
      />

      {/* Category Quick Manager */}
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-4">
        <h2 className="font-serif text-xl text-[#472807]">Collections / Categories</h2>
        <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-3">
          <input
            type="text"
            required
            placeholder="New Collection Name"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            className="px-3.5 py-2 border border-[#E3BE9E] rounded-xl text-sm flex-1 min-w-[200px]"
          />
          <input
            type="text"
            placeholder="Description"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            className="px-3.5 py-2 border border-[#E3BE9E] rounded-xl text-sm flex-1 min-w-[240px]"
          />
          <button
            type="submit"
            disabled={categorySaving}
            className="px-5 py-2 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs font-semibold tracking-wide disabled:cursor-wait disabled:opacity-60"
          >
            {categorySaving ? 'Adding...' : 'Add Collection'}
          </button>
        </form>
        <div className="flex flex-wrap gap-2 pt-2">
          {categories.map((c) => (
            <span
              key={c._id}
              className="px-3.5 py-1.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-full text-xs text-[#472807]"
            >
              {c.name}
            </span>
          ))}
        </div>
      </div>

      {/* Full Product Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-hidden bg-[#472807]/60 p-2 sm:items-center sm:p-4">
          <form
            onSubmit={handleSaveProduct}
            className="flex max-h-[calc(100dvh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#946B4A] bg-[#FFFDF9] sm:max-h-[calc(100dvh-2rem)]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#E3BE9E] bg-[#FFFDF9] px-6 py-4 sm:px-8">
              <h2 className="font-serif text-2xl text-[#472807]">
                {editingId ? 'Edit Product Information' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#FFDEC1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6 sm:px-8">
            {/* 1. Core Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Mango Chocolate Dates"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  URL Slug (auto if blank)
                </label>
                <input
                  type="text"
                  placeholder="mango-chocolate-dates"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Flavour Identity
                </label>
                <select
                  value={form.flavour}
                  onChange={(e) =>
                    setForm({ ...form, flavour: e.target.value as typeof form.flavour })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                >
                  <option value="mango">Mango Flavour</option>
                  <option value="vanilla">Vanilla Flavour</option>
                  <option value="rose">Rose Flavour</option>
                  <option value="assorted">Assorted / Special</option>
                </select>
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Collection / Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Chocolate Couverture Base
                </label>
                <select
                  value={form.chocolateType}
                  onChange={(e) =>
                    setForm({ ...form, chocolateType: e.target.value as typeof form.chocolateType })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                >
                  <option value="dark">Dark Couverture</option>
                  <option value="milk">Milk Couverture</option>
                  <option value="white">White Couverture</option>
                  <option value="ruby">Ruby Couverture</option>
                  <option value="assorted">Assorted</option>
                </select>
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Date Variety
                </label>
                <input
                  type="text"
                  value={form.dateVariety}
                  onChange={(e) => setForm({ ...form, dateVariety: e.target.value })}
                  placeholder="Royal Medjool"
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Base Price (INR) *
                </label>
                <input
                  type="number"
                  required
                  value={form.basePrice}
                  onChange={(e) => updateProductBasePrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Offer / Sale Price (INR)
                </label>
                <input
                  type="number"
                  value={form.discountPrice}
                  onChange={(e) => updateProductDiscountPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                    Cacao (%)
                  </label>
                  <input
                    type="number"
                    value={form.cacaoPercentage}
                    onChange={(e) =>
                      setForm({ ...form, cacaoPercentage: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                    Shelf Life (Days)
                  </label>
                  <input
                    type="number"
                    value={form.shelfLifeDays}
                    onChange={(e) => setForm({ ...form, shelfLifeDays: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                  />
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-[#946B4A] sm:col-span-2 lg:col-span-3">
                Product pricing is linked to the default packaging box. Changing either price updates that box immediately and keeps the storefront price consistent.
              </p>
            </div>

            {/* 2. Copy, Ingredients, Allergens & Highlights */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Short Description *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Concise summary displayed on product cards and header"
                  value={form.shortDescription}
                  onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                  Detailed Description *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Full craft narrative, tasting notes & presentation details"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                    Ingredients (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.ingredientsText}
                    onChange={(e) => setForm({ ...form, ingredientsText: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                    Allergens (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.allergensText}
                    onChange={(e) => setForm({ ...form, allergensText: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="uppercase tracking-wider text-[#946B4A] block mb-1">
                    Key Highlights (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.highlightsText}
                    onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 3. Product Images Upload + Management */}
            <div className="space-y-3 border-t border-[#E3BE9E] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#946B4A] font-semibold block">
                    Product Images
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#946B4A]">
                    Exact box ratio: <strong>4:5 portrait (1080 × 1350 px)</strong> in JPG, PNG, or WebP ≤ 8 MB. Photos fill cards edge-to-edge on both mobile and laptop.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      images: [
                        ...prev.images,
                        { url: '', alt: prev.name, isPrimary: prev.images.length === 0 },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-xs font-semibold text-[#472807] hover:border-[#7A2326] hover:bg-[#FFF5EC] transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Image
                </button>
              </div>
              {uploadError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {uploadError}
                </p>
              )}
              <div className="space-y-2.5">
                {form.images.map((img, i) => (
                  <div
                    key={i}
                    className={`flex flex-col gap-3 rounded-xl border p-3 transition-colors sm:flex-row sm:items-center ${
                      img.isPrimary
                        ? 'border-[#7A2326]/60 bg-[#FFF5EC]'
                        : 'border-[#E3BE9E] bg-[#FFFDF9]'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-lg bg-[#FFDEC1]/30 border border-[#E3BE9E] overflow-hidden shrink-0 flex items-center justify-center">
                      {img.url.trim() ? (
                        <img
                          src={img.url}
                          alt={img.alt || 'Product preview'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] text-[#946B4A] font-medium">No img</span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 grid grid-cols-1 gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-7 flex items-center gap-2 min-w-0">
                        <input
                          type="text"
                          placeholder="Paste image URL or click Upload →"
                          value={img.url}
                          onChange={(e) => updateImageField(i, 'url', e.target.value)}
                          className="h-9 flex-1 min-w-0 px-3 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                        />
                        <label
                          className={`h-9 shrink-0 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#472807] bg-[#472807] text-[#FFFDF9] text-xs font-medium hover:bg-[#7A2326] hover:border-[#7A2326] transition-colors cursor-pointer whitespace-nowrap ${
                            uploadingIndex === i ? 'pointer-events-none opacity-60' : ''
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingIndex === i ? 'Uploading...' : 'Upload'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingIndex !== null}
                            onChange={(e) => void handleRowImageUpload(i, e)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        placeholder="Image Alt Text"
                        value={img.alt}
                        onChange={(e) => updateImageField(i, 'alt', e.target.value)}
                        className="sm:col-span-5 h-9 w-full min-w-0 px-3 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(i)}
                        aria-pressed={img.isPrimary}
                        className={`h-9 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
                          img.isPrimary
                            ? 'bg-[#7A2326] border-[#7A2326] text-[#FFFDF9]'
                            : 'bg-[#FFFDF9] border-[#E3BE9E] text-[#472807] hover:border-[#7A2326] hover:bg-[#FFF5EC]'
                        }`}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            img.isPrimary ? 'fill-[#E9B84A] text-[#E9B84A]' : 'text-[#946B4A]'
                          }`}
                        />
                        {img.isPrimary ? 'Primary' : 'Set Primary'}
                      </button>
                      {form.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeImageRow(i)}
                          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-[#7A2326] hover:bg-red-50 hover:border-red-300 hover:text-red-700 transition-colors"
                          aria-label="Remove image"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Variants / Packaging Sizes */}
            <div className="space-y-2.5 border-t border-[#E3BE9E] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#946B4A] font-semibold">
                    Available Packaging Sizes, Pricing &amp; Stock
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#946B4A]">
                    Each box has its own price. The box marked Default drives product cards and checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      variants: [
                        ...form.variants,
                        {
                          label: '500g Presentation Box',
                          weightGrams: 500,
                          piecesCount: 24,
                          sku: `DP-${Math.floor(10000 + Math.random() * 90000)}`,
                          price: Math.round(form.basePrice * 1.6),
                          discountPrice: undefined,
                          stock: 25,
                          isDefault: false,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-xs font-semibold text-[#472807] hover:border-[#7A2326] hover:bg-[#FFF5EC] transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Box Size
                </button>
              </div>
              <div className="hidden grid-cols-8 gap-2 px-2 text-[10px] uppercase tracking-wider text-[#946B4A] lg:grid">
                <span className="col-span-2">Box label</span>
                <span>Grams</span>
                <span>SKU</span>
                <span>MRP</span>
                <span>Sale</span>
                <span>Stock</span>
                <span>Default</span>
              </div>
              {form.variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-[#E3BE9E] bg-[#FFDEC1]/60 p-2.5 text-xs sm:grid-cols-2 lg:grid-cols-8"
                >
                  <input
                    type="text"
                    value={v.label}
                    onChange={(e) => {
                      updateVariant(idx, { label: e.target.value });
                    }}
                    placeholder="Size Label"
                    className="min-w-0 px-2.5 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl sm:col-span-2 lg:col-span-2"
                  />
                  <input
                    type="number"
                    value={v.weightGrams}
                    onChange={(e) => {
                      updateVariant(idx, { weightGrams: Number(e.target.value) });
                    }}
                    placeholder="Grams"
                    className="min-w-0 px-2.5 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl"
                  />
                  <input
                    type="text"
                    value={v.sku}
                    onChange={(e) => {
                      updateVariant(idx, { sku: e.target.value });
                    }}
                    placeholder="SKU"
                    className="min-w-0 px-2.5 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl"
                  />
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) => {
                      updateVariant(idx, { price: Number(e.target.value) });
                    }}
                    placeholder="MRP ₹"
                    className="min-w-0 px-2.5 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl"
                  />
                  <input
                    type="number"
                    value={v.discountPrice ?? ''}
                    onChange={(e) => {
                      updateVariant(idx, {
                        discountPrice: e.target.value ? Number(e.target.value) : undefined,
                      });
                    }}
                    placeholder="Sale ₹"
                    className="min-w-0 px-2.5 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl"
                  />
                  <input
                    type="number"
                    value={v.stock}
                    onChange={(e) => {
                      updateVariant(idx, { stock: Number(e.target.value) });
                    }}
                    placeholder="Stock"
                    className="min-w-0 px-2.5 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl"
                  />
                  <div className="flex items-center justify-end gap-1.5 sm:col-span-2 lg:col-span-1">
                    <button
                      type="button"
                      onClick={() => setDefaultVariant(idx)}
                      className={`h-9 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                        v.isDefault
                          ? 'bg-[#7A2326] border-[#7A2326] text-[#FFFDF9]'
                          : 'bg-[#FFFDF9] border-[#E3BE9E] text-[#472807] hover:border-[#7A2326]'
                      }`}
                    >
                      {v.isDefault ? 'Default' : 'Set Default'}
                    </button>
                    {form.variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            variants: form.variants.filter((_, i) => i !== idx),
                          })
                        }
                        className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-[#7A2326] hover:bg-red-50 hover:border-red-300 hover:text-red-700 transition-colors"
                        aria-label="Remove size"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* 5. Editable Specifications */}
            <div className="space-y-2 border-t border-[#E3BE9E] pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#946B4A] font-semibold">
                  Product Specifications Table
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      specifications: [...form.specifications, { label: '', value: '' }],
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-xs font-semibold text-[#472807] hover:border-[#7A2326] hover:bg-[#FFF5EC] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Specification
                </button>
              </div>
              {form.specifications.map((sp, i) => (
                <div key={i} className="flex gap-2 items-center text-xs">
                  <input
                    type="text"
                    placeholder="Label (e.g. Packaging Identity)"
                    value={sp.label}
                    onChange={(e) => {
                      const copy = [...form.specifications];
                      copy[i].label = e.target.value;
                      setForm({ ...form, specifications: copy });
                    }}
                    className="flex-1 px-3 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                  />
                  <input
                    type="text"
                    placeholder="Value"
                    value={sp.value}
                    onChange={(e) => {
                      const copy = [...form.specifications];
                      copy[i].value = e.target.value;
                      setForm({ ...form, specifications: copy });
                    }}
                    className="flex-1 px-3 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        specifications: form.specifications.filter((_, idx) => idx !== i),
                      })
                    }
                    className="p-1.5 text-red-700"
                    aria-label="Remove specification"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* 6. Product FAQs */}
            <div className="space-y-2 border-t border-[#E3BE9E] pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-[#946B4A] font-semibold">
                  Product Questions &amp; Answers (FAQs)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      faqs: [...form.faqs, { question: '', answer: '' }],
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-xs font-semibold text-[#472807] hover:border-[#7A2326] hover:bg-[#FFF5EC] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Product FAQ
                </button>
              </div>
              {form.faqs.map((fq, i) => (
                <div key={i} className="flex gap-2 items-start text-xs">
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Question"
                      value={fq.question}
                      onChange={(e) => {
                        const copy = [...form.faqs];
                        copy[i].question = e.target.value;
                        setForm({ ...form, faqs: copy });
                      }}
                      className="px-3 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                    />
                    <input
                      type="text"
                      placeholder="Answer"
                      value={fq.answer}
                      onChange={(e) => {
                        const copy = [...form.faqs];
                        copy[i].answer = e.target.value;
                        setForm({ ...form, faqs: copy });
                      }}
                      className="px-3 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, faqs: form.faqs.filter((_, idx) => idx !== i) })
                    }
                    className="p-1.5 text-red-700 mt-1"
                    aria-label="Remove FAQ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* 7. SEO & Flags */}
            <div className="space-y-3 border-t border-[#E3BE9E] pt-4 text-xs">
              <span className="text-xs uppercase tracking-wider text-[#946B4A] font-semibold block">
                SEO &amp; Storefront Visibility
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="SEO Meta Title"
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                  className="px-3 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                />
                <input
                  type="text"
                  placeholder="SEO Meta Description"
                  value={form.seoDescription}
                  onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                  className="px-3 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                />
                <input
                  type="text"
                  placeholder="SEO Keywords (comma-separated)"
                  value={form.seoKeywordsText}
                  onChange={(e) => setForm({ ...form, seoKeywordsText: e.target.value })}
                  className="px-3 py-2 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Featured on Homepage
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                  />
                  Best Seller Badge
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as 'draft' | 'published' })
                  }
                  className="px-3 py-1.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-xl"
                >
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
            </div>

            </div>
            <div className="shrink-0 border-t border-[#E3BE9E] bg-[#FFFDF9] px-6 py-4 sm:px-8">
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-[#7A2326] text-[#FFFDF9] rounded-xl text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors disabled:opacity-60"
              >
                {saving ? 'Saving Product...' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
