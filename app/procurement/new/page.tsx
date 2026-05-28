"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Vendor, Product, OcrResult } from "@/lib/types";

interface ItemRow {
  productId: string;
  productName: string;
  quantity: string;
  unitPrice: string;
}

export default function NewInvoicePage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [vendorId, setVendorId] = useState("");
  const [newVendorName, setNewVendorName] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [items, setItems] = useState<ItemRow[]>([{ productId: "", productName: "", quantity: "1", unitPrice: "" }]);
  const [note, setNote] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [ocrLoading, setOcrLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/vendors"), fetch("/api/products")]).then(async ([v, p]) => {
      setVendors(await v.json());
      setProducts(await p.json());
    });
  }, []);

  const handleImage = (file: File) => {
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleOcr = async () => {
    if (!imageFile) return;
    setOcrLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("image", imageFile);
      const res = await fetch("/api/invoices/ocr", { method: "POST", body: fd });
      if (!res.ok) throw new Error("OCRに失敗しました");
      const data: OcrResult = await res.json();

      if (data.invoiceDate) setInvoiceDate(data.invoiceDate);
      if (data.note) setNote(data.note);

      // Match or suggest vendor
      if (data.vendorName) {
        const matched = vendors.find((v) => v.name.includes(data.vendorName!) || data.vendorName!.includes(v.name));
        if (matched) setVendorId(matched.id);
        else setNewVendorName(data.vendorName);
      }

      // Map items
      if (data.items?.length) {
        const newItems: ItemRow[] = data.items.map((item) => {
          const matched = products.find(
            (p) => p.name.includes(item.productName) || item.productName.includes(p.name)
          );
          return {
            productId: matched?.id || "",
            productName: matched ? matched.name : item.productName,
            quantity: item.quantity != null ? String(item.quantity) : "1",
            unitPrice: item.unitPrice != null ? String(item.unitPrice) : "",
          };
        });
        setItems(newItems);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "OCRエラー");
    } finally {
      setOcrLoading(false);
    }
  };

  const addItem = () =>
    setItems((prev) => [...prev, { productId: "", productName: "", quantity: "1", unitPrice: "" }]);

  const removeItem = (i: number) =>
    setItems((prev) => prev.filter((_, idx) => idx !== i));

  const updateItem = (i: number, field: keyof ItemRow, value: string) =>
    setItems((prev) => prev.map((item, idx) => (idx === i ? { ...item, [field]: value } : item)));

  const setItemProduct = (i: number, productId: string) => {
    const p = products.find((p) => p.id === productId);
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === i ? { ...item, productId, productName: p?.name || "" } : item
      )
    );
  };

  const total = items.reduce((sum, it) => {
    const q = Number(it.quantity) || 0;
    const u = Number(it.unitPrice) || 0;
    return sum + q * u;
  }, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    let resolvedVendorId = vendorId;

    // Create vendor if new
    if (!vendorId && newVendorName.trim()) {
      const res = await fetch("/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newVendorName.trim() }),
      });
      if (!res.ok) {
        setError("業者の登録に失敗しました");
        return;
      }
      const vendor = await res.json();
      resolvedVendorId = vendor.id;
    }

    if (!resolvedVendorId) {
      setError("業者を選択または入力してください");
      return;
    }

    // Create products if new names given
    const resolvedItems = await Promise.all(
      items.map(async (item) => {
        let { productId } = item;
        if (!productId && item.productName.trim()) {
          const res = await fetch("/api/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: item.productName.trim() }),
          });
          if (res.ok) {
            const product = await res.json();
            productId = product.id;
          }
        }
        return {
          productId,
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || 0,
        };
      })
    );

    const validItems = resolvedItems.filter((it) => it.productId && it.unitPrice > 0);
    if (validItems.length === 0) {
      setError("有効な明細を1件以上入力してください");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId: resolvedVendorId,
          invoiceDate,
          items: validItems,
          imageUrl: imagePreview || "",
          note,
        }),
      });
      if (!res.ok) throw new Error("保存に失敗しました");
      router.push("/procurement");
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存エラー");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-xl font-bold text-gray-900">納品書を入力</h1>

      {/* Image capture */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="font-medium text-gray-800">写真から読み取る</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700"
          >
            <span>📷</span> カメラで撮影
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50"
          >
            <span>🖼</span> ファイルを選択
          </button>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0])}
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleImage(e.target.files[0])}
          />
        </div>

        {imagePreview && (
          <div className="space-y-3">
            <img src={imagePreview} alt="納品書" className="max-h-64 rounded-lg border border-gray-200 object-contain" />
            <button
              type="button"
              onClick={handleOcr}
              disabled={ocrLoading}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
            >
              {ocrLoading ? "読み取り中..." : "AIで内容を読み取る"}
            </button>
          </div>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-5 space-y-5">
        <h2 className="font-medium text-gray-800">仕入情報</h2>

        {error && (
          <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">
            {error}
          </div>
        )}

        {/* Vendor */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">業者</label>
          {vendors.length > 0 && (
            <select
              value={vendorId}
              onChange={(e) => { setVendorId(e.target.value); if (e.target.value) setNewVendorName(""); }}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="">-- 業者を選択 --</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          )}
          {!vendorId && (
            <input
              type="text"
              placeholder="新しい業者名を入力"
              value={newVendorName}
              onChange={(e) => setNewVendorName(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          )}
        </div>

        {/* Date */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">納品日</label>
          <input
            type="date"
            value={invoiceDate}
            onChange={(e) => setInvoiceDate(e.target.value)}
            required
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        {/* Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700">明細</label>
            <button
              type="button"
              onClick={addItem}
              className="text-sm text-green-600 hover:underline"
            >
              + 行を追加
            </button>
          </div>

          <div className="space-y-2">
            {items.map((item, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5">
                  {products.length > 0 ? (
                    <select
                      value={item.productId}
                      onChange={(e) => {
                        if (e.target.value === "__new__") {
                          setItemProduct(i, "");
                        } else {
                          setItemProduct(i, e.target.value);
                        }
                      }}
                      className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                    >
                      <option value="">-- 商品選択 --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  ) : null}
                  {!item.productId && (
                    <input
                      type="text"
                      placeholder="商品名"
                      value={item.productName}
                      onChange={(e) => updateItem(i, "productName", e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm mt-1"
                    />
                  )}
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    placeholder="数量"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateItem(i, "quantity", e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    placeholder="単価(円)"
                    min={0}
                    value={item.unitPrice}
                    onChange={(e) => updateItem(i, "unitPrice", e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm"
                  />
                </div>
                <div className="col-span-2 text-right text-sm text-gray-600">
                  {Number(item.quantity) && Number(item.unitPrice)
                    ? `¥${(Number(item.quantity) * Number(item.unitPrice)).toLocaleString()}`
                    : ""}
                </div>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(i)}
                    className="text-red-400 hover:text-red-600 text-lg leading-none"
                    style={{ gridColumn: "span 0" }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          {total > 0 && (
            <div className="text-right text-sm font-semibold text-gray-900 pt-2 border-t border-gray-100">
              合計: ¥{total.toLocaleString()}
            </div>
          )}
        </div>

        {/* Note */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">備考</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none"
            placeholder="メモ・備考"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-green-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? "保存中..." : "保存する"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/procurement")}
            className="border border-gray-200 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
          >
            キャンセル
          </button>
        </div>
      </form>
    </div>
  );
}
