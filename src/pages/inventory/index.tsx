import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import { useTranslation } from '../../utils/translations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import {
  Package,
  Plus,
  Search,
  Tag,
  Truck,
  AlertTriangle,
  Loader2,
  Trash2,
} from 'lucide-react';

const productSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  sku: z.string().min(2, 'SKU code is required'),
  barcode: z.string().min(2, 'Barcode code is required'),
  categoryId: z.string().uuid('Category is required'),
  supplierId: z.string().uuid().optional().nullable(),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  costPrice: z.coerce.number().min(0, 'Cost price must be 0 or greater'),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  minStockLevel: z.coerce.number().int().min(0).default(5),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

type ProductFormValues = z.infer<typeof productSchema>;

export const InventoryPage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [lowStock, setLowStock] = useState('false');

  // Modals state
  const [isProductOpen, setIsProductOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isSupplierOpen, setIsSupplierOpen] = useState(false);

  // Custom Category & Supplier field states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierContact, setNewSupplierContact] = useState('');
  const [newSupplierPhone, setNewSupplierPhone] = useState('');

  // Fetch Categories
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await api.get('/inventory/categories');
      return res.data.data;
    },
  });

  // Fetch Suppliers
  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const res = await api.get('/inventory/suppliers');
      return res.data.data;
    },
  });

  // Fetch Products
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ['products', search, categoryId, lowStock],
    queryFn: async () => {
      const res = await api.get('/inventory/products', {
        params: { search, categoryId, lowStock },
      });
      return res.data.data;
    },
  });

  // Form Setup for product
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
  });

  // Create Product Mutation
  const createProductMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      return api.post('/inventory/products', values);
    },
    onSuccess: () => {
      toast.success('Product created successfully');
      setIsProductOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to create product');
    },
  });

  // Delete Product Mutation
  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/inventory/products/${id}`);
    },
    onSuccess: () => {
      toast.success('Product deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  // Add Category Mutation
  const createCategoryMutation = useMutation({
    mutationFn: async (name: string) => {
      return api.post('/inventory/categories', { name });
    },
    onSuccess: () => {
      toast.success('Category added');
      setIsCategoryOpen(false);
      setNewCategoryName('');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });

  // Add Supplier Mutation
  const createSupplierMutation = useMutation({
    mutationFn: async (body: any) => {
      return api.post('/inventory/suppliers', body);
    },
    onSuccess: () => {
      toast.success('Supplier added');
      setIsSupplierOpen(false);
      setNewSupplierName('');
      setNewSupplierContact('');
      setNewSupplierPhone('');
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
    },
  });

  const onSubmitProduct = (values: ProductFormValues) => {
    createProductMutation.mutate(values);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('inventory')}</h1>
            <p className="text-sm text-slate-400">Track supplements, products catalog, and warnings</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setIsCategoryOpen(true)} className="gap-2 border-slate-800">
            <Tag className="w-4 h-4" /> Add Category
          </Button>
          <Button variant="outline" onClick={() => setIsSupplierOpen(true)} className="gap-2 border-slate-800">
            <Truck className="w-4 h-4" /> Add Supplier
          </Button>
          <Button onClick={() => setIsProductOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Create Product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <Input
            placeholder="Search by name, SKU, barcode..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
        </div>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50"
        >
          <option value="">All Categories</option>
          {categories.map((cat: any) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={lowStock}
          onChange={(e) => setLowStock(e.target.value)}
          className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50"
        >
          <option value="false">All stock levels</option>
          <option value="true">Low Stock Alerts</option>
        </select>
      </div>

      {/* Catalog Table */}
      {productsLoading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : products.length === 0 ? (
        <div className="glass border border-slate-800/80 rounded-2xl p-16 text-center text-slate-500">
          No inventory products found matching parameters.
        </div>
      ) : (
        <div className="glass border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-950/60 text-xs font-bold text-slate-400 border-b border-slate-900">
                <tr>
                  <th className="px-6 py-4">Product details</th>
                  <th className="px-6 py-4">SKU / Barcode</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Stock level</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {products.map((product: any) => {
                  const isLow = product.stockQuantity <= product.minStockLevel;
                  return (
                    <tr key={product.id} className="hover:bg-slate-900/25 transition-colors">
                      <td className="px-6 py-4 font-semibold text-white">{product.name}</td>
                      <td className="px-6 py-4">
                        <p className="font-mono text-xs text-slate-300">{product.sku}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{product.barcode}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-400">{product.category?.name}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${isLow ? 'text-rose-500' : 'text-slate-200'}`}>
                            {product.stockQuantity} units
                          </span>
                          {isLow && (
                            <span className="flex items-center gap-1 text-[10px] text-rose-400 bg-rose-950/20 border border-rose-950/30 px-1.5 py-0.5 rounded font-bold">
                              <AlertTriangle className="w-3 h-3" /> Low stock
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-bold text-primary">EGP {product.price}</td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this product?')) {
                              deleteProductMutation.mutate(product.id);
                            }
                          }}
                          className="text-rose-400 hover:bg-rose-950/20"
                        >
                          <Trash2 className="w-4 h-4" /> Remove
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      <Modal isOpen={isProductOpen} onClose={() => setIsProductOpen(false)} title="Register Product Item" size="md">
        <form onSubmit={handleSubmit(onSubmitProduct)} className="flex flex-col gap-4">
          <Input label="Product Name" placeholder="e.g. Whey Protein Gold 2KG" error={errors.name?.message} {...register('name')} />

          <div className="grid grid-cols-2 gap-4">
            <Input label="SKU Code" placeholder="W-PROT-01" error={errors.sku?.message} {...register('sku')} />
            <Input label="Barcode" placeholder="622123456789" error={errors.barcode?.message} {...register('barcode')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400">Category</label>
              <select
                className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
                {...register('categoryId')}
              >
                <option value="">Choose category...</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.categoryId?.message && (
                <span className="text-xs text-rose-500 mt-1 block">{errors.categoryId.message}</span>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400">Supplier</label>
              <select
                className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
                {...register('supplierId')}
              >
                <option value="">Choose supplier...</option>
                {suppliers.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Retail Price (EGP)" type="number" step="0.01" placeholder="1800" error={errors.price?.message} {...register('price')} />
            <Input label="Supply Cost (EGP)" type="number" step="0.01" placeholder="1400" error={errors.costPrice?.message} {...register('costPrice')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Stock Count" type="number" placeholder="25" error={errors.stockQuantity?.message} {...register('stockQuantity')} />
            <Input label="Alert Threshold" type="number" placeholder="5" error={errors.minStockLevel?.message} {...register('minStockLevel')} />
          </div>

          <Input label="Value-Added Tax (%)" type="number" placeholder="0" error={errors.taxRate?.message} {...register('taxRate')} />

          <Button type="submit" isLoading={createProductMutation.isPending} className="w-full mt-2">
            Publish Item
          </Button>
        </form>
      </Modal>

      {/* Add Category Modal */}
      <Modal isOpen={isCategoryOpen} onClose={() => setIsCategoryOpen(false)} title="Create Product Category" size="sm">
        <div className="flex flex-col gap-4">
          <Input label="Category Name" placeholder="e.g. Supplements, Beverages" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} />
          <Button
            className="w-full mt-2"
            disabled={!newCategoryName.trim()}
            onClick={() => createCategoryMutation.mutate(newCategoryName)}
            isLoading={createCategoryMutation.isPending}
          >
            Add Category
          </Button>
        </div>
      </Modal>

      {/* Add Supplier Modal */}
      <Modal isOpen={isSupplierOpen} onClose={() => setIsSupplierOpen(false)} title="Register Supplier Partner" size="sm">
        <div className="flex flex-col gap-4">
          <Input label="Supplier Company Name" placeholder="e.g. Max Muscle Egypt" value={newSupplierName} onChange={(e) => setNewSupplierName(e.target.value)} />
          <Input label="Contact Representative" placeholder="Ahmed Ali" value={newSupplierContact} onChange={(e) => setNewSupplierContact(e.target.value)} />
          <Input label="Phone Number" placeholder="01011112222" value={newSupplierPhone} onChange={(e) => setNewSupplierPhone(e.target.value)} />
          <Button
            className="w-full mt-2"
            disabled={!newSupplierName.trim()}
            onClick={() =>
              createSupplierMutation.mutate({
                name: newSupplierName,
                contactName: newSupplierContact,
                phone: newSupplierPhone,
              })
            }
            isLoading={createSupplierMutation.isPending}
          >
            Add Supplier
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default InventoryPage;
