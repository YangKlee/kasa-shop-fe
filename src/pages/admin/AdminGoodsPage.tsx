import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ImagePlus,
  Link as LinkIcon,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useToast } from '../../context/ToastContext';
import * as adminService from '../../services/adminService';
import type {
  AdminCategory,
  CanopyMaterial,
  CatalogStatus,
  FrameMaterial,
  Pagination,
  ProductColor,
  ProductWithCategory,
} from '../../types';
import {
  CANOPY_MATERIAL_OPTIONS,
  formatVND,
  FRAME_MATERIAL_OPTIONS,
  getCanopyMaterialLabel,
  getFrameMaterialLabel,
  getProductColorMeta,
  getProductThumbnail,
  handleProductImageError,
  PRODUCT_COLOR_OPTIONS,
  resolveMediaUrl,
} from '../../utils/format';

type TabMode = 'products' | 'categories';

interface CategoryFormState {
  name: string;
  description: string;
  status: CatalogStatus;
}

interface ProductFormState {
  categoryId: string;
  name: string;
  price: string;
  stock: string;
  description: string;
  colors: ProductColor[];
  canopyMaterial: CanopyMaterial;
  frameMaterial: FrameMaterial;
  dimensions: string;
  weightGrams: string;
  status: CatalogStatus;
  images: adminService.ProductImageInput[];
}

const EMPTY_CAT_FORM: CategoryFormState = {
  name: '',
  description: '',
  status: 'ACTIVE',
};

const EMPTY_PROD_FORM: ProductFormState = {
  categoryId: '',
  name: '',
  price: '',
  stock: '0',
  description: '',
  colors: ['BLACK'],
  canopyMaterial: 'PONGEE',
  frameMaterial: 'ALUMINUM_ALLOY',
  dimensions: '',
  weightGrams: '',
  status: 'ACTIVE',
  images: [],
};

export function AdminGoodsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: TabMode =
    searchParams.get('tab') === 'categories' ? 'categories' : 'products';

  const handleTabChange = (nextTab: TabMode) => {
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [catKeyword, setCatKeyword] = useState('');
  const [catStatus, setCatStatus] = useState<'ALL' | CatalogStatus>('ALL');
  const [catLoading, setCatLoading] = useState(true);

  const [products, setProducts] = useState<ProductWithCategory[]>([]);
  const [prodPagination, setProdPagination] = useState<Pagination>({
    page: 1,
    limit: 15,
    totalItems: 0,
    totalPages: 0,
  });
  const [prodKeyword, setProdKeyword] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodStatus, setProdStatus] = useState<'ALL' | CatalogStatus>('ALL');
  const [prodPage, setProdPage] = useState(1);
  const [prodLoading, setProdLoading] = useState(true);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<AdminCategory | null>(null);
  const [catForm, setCatForm] = useState<CategoryFormState>(EMPTY_CAT_FORM);
  const [catSaving, setCatSaving] = useState(false);

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<ProductWithCategory | null>(
    null,
  );
  const [prodForm, setProdForm] = useState<ProductFormState>(EMPTY_PROD_FORM);
  const [prodSaving, setProdSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');

  const loadCategories = useCallback(async () => {
    setCatLoading(true);
    try {
      const data = await adminService.listCategories({
        keyword: catKeyword,
        status: catStatus,
      });
      setCategories(data);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setCatLoading(false);
    }
  }, [catKeyword, catStatus, showToast]);

  const loadProducts = useCallback(async () => {
    setProdLoading(true);
    try {
      const data = await adminService.listProducts({
        keyword: prodKeyword,
        categoryId: prodCategoryId || undefined,
        status: prodStatus,
        page: prodPage,
        limit: 15,
      });
      setProducts(data.items);
      setProdPagination(data.pagination);
      const nextDrafts: Record<string, string> = {};
      for (const p of data.items) {
        nextDrafts[p.id] = String(p.stock);
      }
      setStockDrafts(nextDrafts);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setProdLoading(false);
    }
  }, [prodKeyword, prodCategoryId, prodStatus, prodPage, showToast]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  // Category Handlers
  const openNewCategoryModal = () => {
    setEditingCat(null);
    setCatForm(EMPTY_CAT_FORM);
    setCatModalOpen(true);
  };

  const openEditCategoryModal = (cat: AdminCategory) => {
    setEditingCat(cat);
    setCatForm({
      name: cat.name,
      description: cat.description,
      status: cat.status,
    });
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatSaving(true);
    try {
      const payload: adminService.CategoryPayload = {
        name: catForm.name.trim(),
        description: catForm.description.trim(),
        status: catForm.status,
      };
      if (editingCat) {
        await adminService.updateCategory(editingCat.id, payload);
        showToast('Cập nhật danh mục thành công.', 'success');
      } else {
        await adminService.createCategory(payload);
        showToast('Tạo danh mục mới thành công.', 'success');
      }
      setCatModalOpen(false);
      await Promise.all([loadCategories(), loadProducts()]);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminCategory) => {
    const confirmed = window.confirm(
      `Bạn muốn xóa / ngừng sử dụng danh mục "${cat.name}"? (Nếu danh mục đã có sản phẩm sẽ tự chuyển sang Ngừng sử dụng).`,
    );
    if (!confirmed) return;
    try {
      const res = await adminService.deleteCategory(cat.id);
      showToast(res.message, 'info');
      await Promise.all([loadCategories(), loadProducts()]);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  // Product Handlers
  const openNewProductModal = () => {
    setEditingProd(null);
    setProdForm({
      ...EMPTY_PROD_FORM,
      categoryId: categories[0]?.id ?? '',
    });
    setImageUrlInput('');
    setProdModalOpen(true);
  };

  const openEditProductModal = (prod: ProductWithCategory) => {
    setEditingProd(prod);
    setProdForm({
      categoryId: prod.categoryId,
      name: prod.name,
      price: String(prod.price),
      stock: String(prod.stock),
      description: prod.description,
      colors: prod.colors.length > 0 ? [...prod.colors] : ['BLACK'],
      canopyMaterial: prod.canopyMaterial,
      frameMaterial: prod.frameMaterial,
      dimensions: prod.dimensions,
      weightGrams: String(prod.weightGrams),
      status: prod.status,
      images: prod.images.map((img, idx) => ({
        imageUrl: img.imageUrl,
        isThumbnail: img.isThumbnail,
        sortOrder: idx,
      })),
    });
    setImageUrlInput('');
    setProdModalOpen(true);
  };

  const toggleProdColor = (color: ProductColor) => {
    setProdForm((prev) => ({
      ...prev,
      colors: prev.colors.includes(color)
        ? prev.colors.filter((c) => c !== color)
        : [...prev.colors, color],
    }));
  };

  const handleUploadImageFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploaded = await adminService.uploadProductImage(file);
      setProdForm((prev) => {
        const nextImages = [
          ...prev.images,
          {
            imageUrl: uploaded.imageUrl,
            isThumbnail: prev.images.length === 0,
            sortOrder: prev.images.length,
          },
        ];
        return { ...prev, images: nextImages };
      });
      showToast('Đã tải ảnh lên máy chủ.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddExternalImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith('http://') &&
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('/uploads/')
    ) {
      showToast(
        'URL ảnh phải bắt đầu bằng http://, https:// hoặc /uploads/.',
        'error',
      );
      return;
    }

    setProdForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          imageUrl: trimmed,
          isThumbnail: prev.images.length === 0,
          sortOrder: prev.images.length,
        },
      ],
    }));
    setImageUrlInput('');
  };

  const setThumbnailIndex = (idx: number) => {
    setProdForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({
        ...img,
        isThumbnail: i === idx,
      })),
    }));
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    setProdForm((prev) => {
      if (targetIdx < 0 || targetIdx >= prev.images.length) return prev;
      const copy = [...prev.images];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return {
        ...prev,
        images: copy.map((img, i) => ({ ...img, sortOrder: i })),
      };
    });
  };

  const removeImageIndex = (idx: number) => {
    setProdForm((prev) => {
      const next = prev.images
        .filter((_, i) => i !== idx)
        .map((img, i) => ({ ...img, sortOrder: i }));
      if (next.length > 0 && !next.some((img) => img.isThumbnail)) {
        next[0].isThumbnail = true;
      }
      return { ...prev, images: next };
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (prodForm.colors.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 màu sắc.', 'error');
      return;
    }
    setProdSaving(true);
    try {
      const payload: adminService.ProductPayload = {
        categoryId: prodForm.categoryId,
        name: prodForm.name.trim(),
        price: Number(prodForm.price),
        stock: Number(prodForm.stock),
        description: prodForm.description.trim(),
        colors: prodForm.colors,
        canopyMaterial: prodForm.canopyMaterial,
        frameMaterial: prodForm.frameMaterial,
        dimensions: prodForm.dimensions.trim(),
        weightGrams: Number(prodForm.weightGrams),
        status: prodForm.status,
        images: prodForm.images,
      };

      if (editingProd) {
        await adminService.updateProduct(editingProd.id, payload);
        showToast('Cập nhật sản phẩm thành công.', 'success');
      } else {
        await adminService.createProduct(payload);
        showToast('Tạo sản phẩm mới thành công.', 'success');
      }
      setProdModalOpen(false);
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setProdSaving(false);
    }
  };

  const handleQuickStockUpdate = async (prodId: string) => {
    const raw = stockDrafts[prodId];
    const nextStock = Number(raw);
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      showToast('Tồn kho phải là số nguyên không âm.', 'error');
      return;
    }
    try {
      await adminService.updateProductStock(prodId, nextStock);
      showToast('Đã cập nhật tồn kho.', 'success');
      await loadProducts();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleDeleteProduct = async (prod: ProductWithCategory) => {
    const confirmed = window.confirm(
      `Bạn muốn xóa / ngừng kinh doanh sản phẩm "${prod.name}" (${prod.skuCode})?`,
    );
    if (!confirmed) return;
    try {
      const res = await adminService.deleteProduct(prod.id);
      showToast(res.message, 'info');
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AdminLayout
      title="Quản lý Hàng hóa"
      subtitle="Quản lý Danh mục, Sản phẩm (1-SKU), hình ảnh (tải lên hoặc URL) và tồn kho"
    >
      {/* Sub-tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleTabChange('products')}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
              activeTab === 'products'
                ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#2D1E24]'
                : 'border-[#F0CFA0] bg-[#FFFDF8] text-[#5C4750]'
            }`}
          >
            Sản phẩm ({prodPagination.totalItems})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('categories')}
            className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${
              activeTab === 'categories'
                ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#2D1E24]'
                : 'border-[#F0CFA0] bg-[#FFFDF8] text-[#5C4750]'
            }`}
          >
            Danh mục ({categories.length})
          </button>
        </div>

        {activeTab === 'products' ? (
          <button
            type="button"
            disabled={categories.length === 0}
            onClick={openNewProductModal}
            title={
              categories.length === 0
                ? 'Vui lòng tạo ít nhất 1 danh mục trước khi thêm sản phẩm'
                : 'Thêm sản phẩm mới'
            }
            className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm"
          >
            <Plus className="h-4 w-4" />
            Thêm sản phẩm mới
          </button>
        ) : (
          <button
            type="button"
            onClick={openNewCategoryModal}
            className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm"
          >
            <Plus className="h-4 w-4" />
            Thêm danh mục mới
          </button>
        )}
      </div>

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="kasa-card grid gap-3 p-4 sm:grid-cols-3">
            <div className="flex items-center rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2">
              <Search className="mr-2 h-4 w-4 text-[#5C4750]" />
              <input
                type="search"
                value={prodKeyword}
                onChange={(e) => {
                  setProdKeyword(e.target.value);
                  setProdPage(1);
                }}
                placeholder="Tìm tên sản phẩm hoặc mã SKU..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>

            <select
              value={prodCategoryId}
              onChange={(e) => {
                setProdCategoryId(e.target.value);
                setProdPage(1);
              }}
              aria-label="Lọc theo danh mục"
              className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>

            <select
              value={prodStatus}
              onChange={(e) => {
                setProdStatus(e.target.value as 'ALL' | CatalogStatus);
                setProdPage(1);
              }}
              aria-label="Lọc theo trạng thái sản phẩm"
              className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang bán (ACTIVE)</option>
              <option value="INACTIVE">Ngừng bán (INACTIVE)</option>
            </select>
          </div>

          {prodLoading ? (
            <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
              Đang tải danh sách sản phẩm...
            </div>
          ) : products.length === 0 ? (
            <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
              {categories.length === 0
                ? 'Chưa có danh mục nào. Hãy tạo danh mục trước ở tab Danh mục.'
                : 'Chưa có sản phẩm nào phù hợp. Nhấn "Thêm sản phẩm mới" để bắt đầu.'}
            </div>
          ) : (
            <div className="kasa-card overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#F3D4DA] bg-[#FFE8C4]/50 text-xs uppercase text-[#5C4750]">
                  <tr>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Giá bán</th>
                    <th className="px-4 py-3">Tồn kho nhanh</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3D4DA]">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FFF4DE]/45">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={getProductThumbnail(p.images)}
                            alt={p.name}
                            onError={handleProductImageError}
                            className="h-12 w-12 shrink-0 rounded-lg border border-[#F0CFA0] bg-[#FFF4DE] object-cover"
                          />
                          <div>
                            <p className="font-semibold text-[#2D1E24]">
                              {p.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C4750]">
                              <span>
                                SKU: <span className="font-mono break-all">{p.skuCode}</span>
                              </span>
                              <span>•</span>
                              <span className="inline-flex flex-wrap items-center gap-1">
                                {(p.colors.length > 0 ? p.colors : ['BLACK']).map((c) => {
                                  const meta = getProductColorMeta(c);
                                  return (
                                    <span
                                      key={c}
                                      title={meta.label}
                                      className="inline-block h-2.5 w-2.5 rounded-full border border-[#2D1E24]/25"
                                      style={{ background: meta.swatchBackground }}
                                    />
                                  );
                                })}
                                <span>
                                  {(p.colors.length > 0 ? p.colors : ['BLACK'])
                                    .map((c) => getProductColorMeta(c).label)
                                    .join(', ')}
                                </span>
                              </span>
                              <span>•</span>
                              <span>{p.images.length} ảnh</span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#5C4750]">
                              Tán: {getCanopyMaterialLabel(p.canopyMaterial)} • Khung:{' '}
                              {getFrameMaterialLabel(p.frameMaterial)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5C4750]">
                        {p.category.name}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#B84A69]">
                        {formatVND(p.price)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            value={stockDrafts[p.id] ?? String(p.stock)}
                            onChange={(e) =>
                              setStockDrafts((prev) => ({
                                ...prev,
                                [p.id]: e.target.value,
                              }))
                            }
                            aria-label={`Tồn kho ${p.name}`}
                            className="w-20 rounded-lg border border-[#F0CFA0] bg-[#FFF4DE] px-2 py-1 text-xs focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleQuickStockUpdate(p.id)}
                            className="rounded-lg bg-[#FFE8C4] px-2.5 py-1 text-xs font-semibold hover:bg-[#FFCED8]"
                          >
                            Lưu
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            p.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(p)}
                            title="Sửa sản phẩm"
                            className="rounded-lg p-1.5 hover:bg-[#FFE8C4]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(p)}
                            title="Xóa / Ngừng bán"
                            className="rounded-lg p-1.5 text-rose-700 hover:bg-[#FFDDDD]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {prodPagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={prodPage <= 1}
                onClick={() => setProdPage((p) => p - 1)}
                className="kasa-btn-secondary rounded-full px-4 py-1.5 text-xs disabled:opacity-50"
              >
                ← Trước
              </button>
              <span className="px-3 py-1.5 text-xs font-medium">
                Trang {prodPagination.page} / {prodPagination.totalPages}
              </span>
              <button
                type="button"
                disabled={prodPage >= prodPagination.totalPages}
                onClick={() => setProdPage((p) => p + 1)}
                className="kasa-btn-secondary rounded-full px-4 py-1.5 text-xs disabled:opacity-50"
              >
                Sau →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="kasa-card grid gap-3 p-4 sm:grid-cols-2">
            <div className="flex items-center rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2">
              <Search className="mr-2 h-4 w-4 text-[#5C4750]" />
              <input
                type="search"
                value={catKeyword}
                onChange={(e) => setCatKeyword(e.target.value)}
                placeholder="Tìm mã hoặc tên danh mục..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>

            <select
              value={catStatus}
              onChange={(e) =>
                setCatStatus(e.target.value as 'ALL' | CatalogStatus)
              }
              aria-label="Lọc trạng thái danh mục"
              className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
              <option value="INACTIVE">Ngừng sử dụng (INACTIVE)</option>
            </select>
          </div>

          {catLoading ? (
            <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
              Đang tải danh mục...
            </div>
          ) : categories.length === 0 ? (
            <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
              Chưa có danh mục nào. Nhấn &quot;Thêm danh mục mới&quot; để khởi
              tạo danh mục đầu tiên.
            </div>
          ) : (
            <div className="kasa-card overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#F3D4DA] bg-[#FFE8C4]/50 text-xs uppercase text-[#5C4750]">
                  <tr>
                    <th className="px-4 py-3">Mã</th>
                    <th className="px-4 py-3">Tên danh mục</th>
                    <th className="px-4 py-3">Số sản phẩm</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3D4DA]">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-[#FFF4DE]/45">
                      <td className="max-w-[220px] break-all px-4 py-3 font-mono text-xs font-bold">
                        {cat.code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{cat.name}</p>
                        <p className="line-clamp-1 text-xs text-[#5C4750]">
                          {cat.description}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        {cat._count?.products ?? 0}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            cat.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-rose-100 text-rose-900'
                          }`}
                        >
                          {cat.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCategoryModal(cat)}
                            title="Sửa danh mục"
                            className="rounded-lg p-1.5 hover:bg-[#FFE8C4]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCategory(cat)}
                            title="Xóa / Ngừng sử dụng"
                            className="rounded-lg p-1.5 text-rose-700 hover:bg-[#FFDDDD]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Category Modal */}
      {catModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div className="kasa-card w-full max-w-lg p-6">
            <div className="flex items-center justify-between border-b border-[#F3D4DA] pb-3">
              <h2 className="font-serif text-xl font-bold">
                {editingCat ? 'Cập nhật danh mục' : 'Thêm danh mục mới'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-full p-1 hover:bg-[#FFDDDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-3.5">
              {editingCat && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Mã danh mục (tự sinh GUID)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingCat.code}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full cursor-default rounded-xl border border-[#F0CFA0] bg-[#FFF4DE]/60 px-3 py-2 font-mono text-xs text-[#5C4750] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold">
                    Tên danh mục *
                  </label>
                  <input
                    type="text"
                    required
                    value={catForm.name}
                    onChange={(e) =>
                      setCatForm({ ...catForm, name: e.target.value })
                    }
                    placeholder="Ô gấp gọn"
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Trạng thái
                  </label>
                  <select
                    value={catForm.status}
                    onChange={(e) =>
                      setCatForm({
                        ...catForm,
                        status: e.target.value as CatalogStatus,
                      })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Mô tả *
                </label>
                <textarea
                  rows={3}
                  required
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm({ ...catForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="kasa-btn-secondary rounded-full px-4 py-2 text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={catSaving}
                  className="kasa-btn-primary rounded-full px-5 py-2 text-sm"
                >
                  {catSaving ? 'Đang lưu...' : 'Lưu danh mục'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {prodModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div className="kasa-card max-h-[92vh] w-full max-w-3xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-[#F3D4DA] pb-3">
              <h2 className="font-serif text-xl font-bold">
                {editingProd ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}
              </h2>
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="rounded-full p-1 hover:bg-[#FFDDDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              {editingProd && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Mã SKU (tự sinh GUID)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={editingProd.skuCode}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full cursor-default rounded-xl border border-[#F0CFA0] bg-[#FFF4DE]/60 px-3 py-2 font-mono text-xs text-[#5C4750] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Danh mục *
                  </label>
                  <select
                    required
                    value={prodForm.categoryId}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, categoryId: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Trạng thái
                  </label>
                  <select
                    value={prodForm.status}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        status: e.target.value as CatalogStatus,
                      })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Tên sản phẩm *
                </label>
                <input
                  type="text"
                  required
                  value={prodForm.name}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Giá bán (VND) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={prodForm.price}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, price: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Tồn kho *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={prodForm.stock}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, stock: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Trọng lượng (gram) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={prodForm.weightGrams}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, weightGrams: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold">
                    Màu sắc phối trên sản phẩm *
                  </label>
                  <span
                    className={`text-xs font-semibold ${
                      prodForm.colors.length === 0
                        ? 'text-rose-700'
                        : 'text-[#B84A69]'
                    }`}
                  >
                    {prodForm.colors.length === 0
                      ? 'Vui lòng chọn ít nhất 1 màu'
                      : `Đã chọn ${prodForm.colors.length} màu`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 rounded-2xl border border-[#F0CFA0] bg-[#FFF4DE]/60 p-3">
                  {PRODUCT_COLOR_OPTIONS.map((opt) => {
                    const selected = prodForm.colors.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => toggleProdColor(opt.value)}
                        aria-pressed={selected}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[#B84A69] bg-[#FFCED8] font-semibold text-[#2D1E24]'
                            : 'border-[#F0CFA0] bg-[#FFFDF8] text-[#5C4750] hover:bg-[#FFDDDD]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-[#2D1E24]/25"
                          style={{ background: opt.swatchBackground }}
                        />
                        <span>{opt.label}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-[#B84A69]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Chất liệu tán *
                  </label>
                  <select
                    required
                    aria-label="Chất liệu tán"
                    value={prodForm.canopyMaterial}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        canopyMaterial: e.target.value as CanopyMaterial,
                      })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  >
                    {CANOPY_MATERIAL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Chất liệu khung *
                  </label>
                  <select
                    required
                    aria-label="Chất liệu khung"
                    value={prodForm.frameMaterial}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        frameMaterial: e.target.value as FrameMaterial,
                      })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  >
                    {FRAME_MATERIAL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold">
                    Kích thước *
                  </label>
                  <input
                    type="text"
                    required
                    value={prodForm.dimensions}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, dimensions: e.target.value })
                    }
                    placeholder="Mở 98cm, gấp 28cm"
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Mô tả sản phẩm *
                </label>
                <textarea
                  rows={3}
                  required
                  value={prodForm.description}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              {/* Multi-image manager (Upload + External URL) */}
              <div className="rounded-2xl border border-[#F0CFA0] bg-[#FFF4DE]/75 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#2D1E24]">
                  <ImagePlus className="h-4 w-4 text-[#B84A69]" />
                  <span>Hình ảnh sản phẩm (Tải lên từ máy hoặc nhập URL)</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="kasa-btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs">
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {uploadingImage ? 'Đang tải ảnh...' : 'Chọn ảnh từ máy'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingImage}
                      onChange={handleUploadImageFile}
                      className="hidden"
                    />
                  </label>

                  <div className="flex flex-1 items-center gap-1.5">
                    <div className="flex flex-1 items-center rounded-full border border-[#F0CFA0] bg-[#FFFDF8] px-3 py-1.5">
                      <LinkIcon className="mr-1.5 h-3.5 w-3.5 text-[#5C4750]" />
                      <input
                        type="url"
                        value={imageUrlInput}
                        onChange={(e) => setImageUrlInput(e.target.value)}
                        placeholder="https://... hoặc /uploads/products/..."
                        className="w-full bg-transparent text-xs focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddExternalImageUrl}
                      className="rounded-full bg-[#FFCED8] px-3 py-1.5 text-xs font-semibold hover:bg-[#FFBBC9]"
                    >
                      Thêm URL
                    </button>
                  </div>
                </div>

                {prodForm.images.length > 0 && (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {prodForm.images.map((img, idx) => (
                      <div
                        key={`${img.imageUrl}-${idx}`}
                        className="flex items-center gap-2.5 rounded-xl border border-[#F3D4DA] bg-[#FFFDF8] p-2"
                      >
                        <img
                          src={resolveMediaUrl(img.imageUrl)}
                          alt={`Ảnh ${idx + 1}`}
                          onError={handleProductImageError}
                          className="h-12 w-12 shrink-0 rounded-lg border border-[#F0CFA0] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11px] text-[#5C4750]">
                            {img.imageUrl}
                          </p>
                          <div className="mt-1 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setThumbnailIndex(idx)}
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                img.isThumbnail
                                  ? 'bg-[#FFCED8] text-[#2D1E24]'
                                  : 'bg-[#FFF4DE] text-[#5C4750]'
                              }`}
                            >
                              <Star className="h-3 w-3" />
                              {img.isThumbnail ? 'Ảnh đại diện' : 'Đặt đại diện'}
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            className="rounded p-0.5 hover:bg-[#FFE8C4] disabled:opacity-30"
                            aria-label="Lên"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === prodForm.images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            className="rounded p-0.5 hover:bg-[#FFE8C4] disabled:opacity-30"
                            aria-label="Xuống"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeImageIndex(idx)}
                          className="rounded p-1 text-rose-700 hover:bg-[#FFDDDD]"
                          aria-label="Xóa ảnh"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="kasa-btn-secondary rounded-full px-4 py-2 text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={prodSaving}
                  className="kasa-btn-primary rounded-full px-5 py-2 text-sm"
                >
                  {prodSaving ? 'Đang lưu...' : 'Lưu sản phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
