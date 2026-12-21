import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Droplet,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const STATUS_OPTIONS = [
  { value: 'planlandi', label: 'Planlandı' },
  { value: 'tamamlandi', label: 'Tamamlandı' },
  { value: 'iptal', label: 'İptal' },
];

const STATUS_META = {
  tamamlandi: {
    label: 'Tamamlandı',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  planlandi: {
    label: 'Planlandı',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  iptal: {
    label: 'İptal',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

function getTodayInputValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toDateInputValue(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return '-';
  const normalized =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T00:00:00`
      : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function createInitialForm() {
  return {
    bagisci_id: '',
    bagis_noktasi_id: '',
    bagis_tarihi: getTodayInputValue(),
    miktar_ml: 450,
    durum: 'planlandi',
    aciklama: '',
  };
}

export default function BagisKayitlariPage() {
  const { isAdmin } = useAuth();

  const [kayitlar, setKayitlar] = useState([]);
  const [bagiscilar, setBagiscilar] = useState([]);
  const [noktalar, setNoktalar] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  // Filtre state'leri
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [bagisciFilter, setBagisciFilter] = useState('');
  const [noktaFilter, setNoktaFilter] = useState('');
  const [durumFilter, setDurumFilter] = useState('');
  const [baslangicTarihi, setBaslangicTarihi] = useState('');
  const [bitisTarihi, setBitisTarihi] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Yükleme ve bildirim state'leri
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [quickUpdatingId, setQuickUpdatingId] = useState(null);

  // Ekle / Düzenle modal state'leri
  const [formOpen, setFormOpen] = useState(false);
  const [editingKayit, setEditingKayit] = useState(null);
  const [form, setForm] = useState(createInitialForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Silme onay modal state'leri
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Arama için 300ms debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Seçim kutuları için bağışçı ve nokta listelerini çek
  useEffect(() => {
    let active = true;

    Promise.all([
      api.get('/bagiscilar', { params: { page: 1, limit: 100, sort: 'ad_asc' } }),
      api.get('/bagis-noktalari'),
    ])
      .then(([bagisciRes, noktaRes]) => {
        if (!active) return;
        setBagiscilar(Array.isArray(bagisciRes.data?.data) ? bagisciRes.data.data : []);
        setNoktalar(Array.isArray(noktaRes.data?.data) ? noktaRes.data.data : []);
      })
      .catch(() => {
        if (!active) return;
        setBagiscilar([]);
        setNoktalar([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchKayitlar = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = { page, limit };
    if (debouncedQ) params.q = debouncedQ;
    if (bagisciFilter) params.bagisci_id = bagisciFilter;
    if (noktaFilter) params.bagis_noktasi_id = noktaFilter;
    if (durumFilter) params.durum = durumFilter;
    if (baslangicTarihi) params.baslangic_tarihi = baslangicTarihi;
    if (bitisTarihi) params.bitis_tarihi = bitisTarihi;

    try {
      const res = await api.get('/bagis-kayitlari', { params });
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      const meta = res.data?.pagination || {};
      setKayitlar(rows);
      setPagination({
        page: Number(meta.page) || page,
        limit: Number(meta.limit) || limit,
        total: Number(meta.total) || rows.length,
        totalPages: Math.max(1, Number(meta.totalPages) || 1),
      });
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Bağış kayıtları listelenirken bir hata oluştu.')
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedQ,
    bagisciFilter,
    noktaFilter,
    durumFilter,
    baslangicTarihi,
    bitisTarihi,
  ]);

  useEffect(() => {
    fetchKayitlar();
  }, [fetchKayitlar]);

  // Açık modalı Escape ile kapat
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
        setDeleteError('');
      } else if (formOpen && !saving) {
        setFormOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, deleting, formOpen, saving]);

  const hasActiveFilters = Boolean(
    searchInput ||
      bagisciFilter ||
      noktaFilter ||
      durumFilter ||
      baslangicTarihi ||
      bitisTarihi
  );

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQ('');
    setBagisciFilter('');
    setNoktaFilter('');
    setDurumFilter('');
    setBaslangicTarihi('');
    setBitisTarihi('');
    setPage(1);
  };

  const showSuccess = (message) => {
    setFeedback({ type: 'success', message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const openCreateModal = () => {
    setEditingKayit(null);
    setForm({
      ...createInitialForm(),
      bagisci_id: bagiscilar[0]?.id ? String(bagiscilar[0].id) : '',
      bagis_noktasi_id: noktalar[0]?.id ? String(noktalar[0].id) : '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (row) => {
    setEditingKayit(row);
    setForm({
      bagisci_id: row.bagisci_id ? String(row.bagisci_id) : '',
      bagis_noktasi_id: row.bagis_noktasi_id ? String(row.bagis_noktasi_id) : '',
      bagis_tarihi: toDateInputValue(row.bagis_tarihi),
      miktar_ml: Number(row.miktar_ml) || 450,
      durum: row.durum || 'planlandi',
      aciklama: row.aciklama || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleQuickComplete = async (row) => {
    setQuickUpdatingId(row.id);
    setError('');
    try {
      await api.patch(`/bagis-kayitlari/${row.id}`, { durum: 'tamamlandi' });
      showSuccess(`${row.bagisci_ad_soyad || 'Kayıt'} tamamlandı olarak işaretlendi.`);
      await fetchKayitlar();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Kayıt durumu güncellenemedi.'));
    } finally {
      setQuickUpdatingId(null);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.bagisci_id) {
      setFormError('Lütfen bir bağışçı seçin.');
      return;
    }
    if (!form.bagis_noktasi_id) {
      setFormError('Lütfen bir bağış noktası seçin.');
      return;
    }
    const miktar = Number(form.miktar_ml);
    if (!Number.isInteger(miktar) || miktar < 200 || miktar > 600) {
      setFormError('Miktar 200 ile 600 ml arasında tam sayı olmalıdır.');
      return;
    }

    const payload = {
      bagisci_id: Number(form.bagisci_id),
      bagis_noktasi_id: Number(form.bagis_noktasi_id),
      bagis_tarihi: form.bagis_tarihi || getTodayInputValue(),
      miktar_ml: miktar,
      durum: form.durum,
      aciklama: form.aciklama.trim() ? form.aciklama.trim() : null,
    };

    setSaving(true);
    try {
      if (editingKayit) {
        await api.patch(`/bagis-kayitlari/${editingKayit.id}`, payload);
        showSuccess('Bağış kaydı güncellendi.');
      } else {
        await api.post('/bagis-kayitlari', payload);
        showSuccess('Yeni bağış kaydı eklendi.');
        setPage(1);
      }
      setFormOpen(false);
      await fetchKayitlar();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Bağış kaydı kaydedilemedi.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');

    try {
      await api.delete(`/bagis-kayitlari/${deleteTarget.id}`);
      setDeleteTarget(null);
      showSuccess('Bağış kaydı silindi.');

      if (kayitlar.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await fetchKayitlar();
      }
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, 'Bağış kaydı silinemedi.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Üst Başlık */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Bağış Kayıtları</h2>
          <p className="mt-1 text-sm text-slate-600">
            Planlanan, tamamlanan ve iptal edilen bağış hareketlerini takip edin.
            {!isAdmin &&
              ' Kayıt ekleme, güncelleme ve silme işlemleri yönetici yetkisi gerektirir.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchKayitlar}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            title="Listeyi yenile"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Yenile</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Yeni Kayıt
            </button>
          )}
        </div>
      </div>

      {/* Başarı Bildirimi */}
      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-600 hover:text-emerald-800"
            aria-label="Bildirimi kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filtre Çubuğu */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Bağışçı, merkez veya açıklama ara..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={bagisciFilter}
              onChange={(e) => {
                setBagisciFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Bağışçı filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Tüm Bağışçılar</option>
              {bagiscilar.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.ad_soyad} ({b.kan_grubu_kod || '-'})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={noktaFilter}
              onChange={(e) => {
                setNoktaFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Bağış noktası filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Tüm Noktalar</option>
              {noktalar.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.ad} ({n.sehir})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={durumFilter}
              onChange={(e) => {
                setDurumFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Durum filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Tüm Durumlar</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>Başlangıç:</span>
              <input
                type="date"
                value={baslangicTarihi}
                onChange={(e) => {
                  setBaslangicTarihi(e.target.value);
                  setPage(1);
                }}
                aria-label="Başlangıç tarihi"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-red-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>Bitiş:</span>
              <input
                type="date"
                value={bitisTarihi}
                onChange={(e) => {
                  setBitisTarihi(e.target.value);
                  setPage(1);
                }}
                aria-label="Bitiş tarihi"
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 focus:border-red-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Toplam <strong className="text-slate-700">{pagination.total}</strong> kayıt
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-semibold text-red-600 hover:text-red-700"
              >
                <X className="h-3.5 w-3.5" />
                Filtreleri temizle
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hata Durumu */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Kayıt Tablosu */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-red-600" />
            <span className="text-sm font-medium">Bağış kayıtları yükleniyor...</span>
          </div>
        ) : kayitlar.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <ClipboardList className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              Gösterilecek bağış kaydı bulunamadı
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilters
                ? 'Arama veya tarih filtrelerinizi değiştirmeyi deneyin.'
                : isAdmin
                  ? 'İlk kaydı oluşturmak için "Yeni Kayıt" butonunu kullanın.'
                  : 'Sistemde henüz bağış kaydı bulunmuyor.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Bağışçı</th>
                  <th className="px-5 py-3.5">Bağış Noktası</th>
                  <th className="px-5 py-3.5">Tarih</th>
                  <th className="px-5 py-3.5">Miktar</th>
                  <th className="px-5 py-3.5">Durum</th>
                  <th className="px-5 py-3.5">Açıklama</th>
                  {isAdmin && <th className="px-5 py-3.5 text-right">İşlemler</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kayitlar.map((row) => {
                  const meta = STATUS_META[row.durum] || {
                    label: row.durum || '-',
                    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
                  };
                  const isQuickLoading = quickUpdatingId === row.id;

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {row.bagisci_ad_soyad || '-'}
                        </p>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-bold text-red-700">
                          <Droplet className="h-2.5 w-2.5 fill-current" />
                          {row.kan_grubu_kod || '-'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-800">
                          {row.bagis_noktasi_ad || '-'}
                        </p>
                        {(row.bagis_noktasi_ilce || row.bagis_noktasi_sehir) && (
                          <p className="text-xs text-slate-500">
                            {[row.bagis_noktasi_ilce, row.bagis_noktasi_sehir]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatDate(row.bagis_tarihi)}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800 whitespace-nowrap">
                        {row.miktar_ml ? `${row.miktar_ml} ml` : '-'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 max-w-[200px]">
                        <p
                          className="truncate text-xs text-slate-500"
                          title={row.aciklama || ''}
                        >
                          {row.aciklama || '-'}
                        </p>
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            {row.durum === 'planlandi' && (
                              <button
                                type="button"
                                disabled={isQuickLoading}
                                onClick={() => handleQuickComplete(row)}
                                className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 disabled:opacity-50 transition-colors"
                                title="Tamamlandı olarak işaretle"
                                aria-label="Tamamlandı olarak işaretle"
                              >
                                {isQuickLoading ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4" />
                                )}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(row)}
                              className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                              title="Düzenle"
                              aria-label="Düzenle"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget(row);
                              }}
                              className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                              title="Sil"
                              aria-label="Sil"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Sayfalama */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Sayfa başına:</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Sayfa başına kayıt sayısı"
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-red-500 focus:outline-none"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs font-medium text-slate-600">
              Sayfa {pagination.page} / {pagination.totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={pagination.page <= 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Önceki
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((prev) => Math.min(pagination.totalPages, prev + 1))
                }
                disabled={pagination.page >= pagination.totalPages || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Sonraki
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Ekle / Düzenle Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => !saving && setFormOpen(false)}
          />
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingKayit ? 'Bağış Kaydını Düzenle' : 'Yeni Bağış Kaydı Ekle'}
              </h3>
              <button
                type="button"
                onClick={() => !saving && setFormOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="overflow-y-auto px-6 py-5 space-y-4"
            >
              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Bağışçı *
                </label>
                <select
                  required
                  value={form.bagisci_id}
                  onChange={(e) => setForm({ ...form, bagisci_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="">Seçiniz</option>
                  {bagiscilar.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.ad_soyad} — {b.kan_grubu_kod || '-'} ({b.sehir})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Bağış Noktası *
                </label>
                <select
                  required
                  value={form.bagis_noktasi_id}
                  onChange={(e) =>
                    setForm({ ...form, bagis_noktasi_id: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                >
                  <option value="">Seçiniz</option>
                  {noktalar.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.ad} — {n.ilce}, {n.sehir}
                      {!n.aktif ? ' (Pasif)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Bağış Tarihi *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.bagis_tarihi}
                    onChange={(e) => setForm({ ...form, bagis_tarihi: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Miktar (ml) *
                  </label>
                  <input
                    type="number"
                    required
                    min={200}
                    max={600}
                    step={1}
                    value={form.miktar_ml}
                    onChange={(e) => setForm({ ...form, miktar_ml: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Durum *
                  </label>
                  <select
                    required
                    value={form.durum}
                    onChange={(e) => setForm({ ...form, durum: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Açıklama
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.aciklama}
                  onChange={(e) => setForm({ ...form, aciklama: e.target.value })}
                  placeholder="Randevu notu veya işlem açıklaması (isteğe bağlı)..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingKayit ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Silme Onayı Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => !deleting && setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Bağış Kaydını Sil
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              <strong className="text-slate-900">
                {deleteTarget.bagisci_ad_soyad || 'Seçili bağışçı'}
              </strong>{' '}
              için{' '}
              <strong className="text-slate-900">
                {formatDate(deleteTarget.bagis_tarihi)}
              </strong>{' '}
              tarihli kaydı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
            </p>

            {deleteError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError('');
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}