import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Eye,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const INITIAL_FORM = {
  ad_soyad: '',
  email: '',
  telefon: '',
  dogum_tarihi: '',
  sehir: '',
  kan_grubu_id: '',
  aktif: true,
  notlar: '',
};

const SORT_OPTIONS = [
  { value: 'yeni', label: 'En yeni kayıt' },
  { value: 'eski', label: 'En eski kayıt' },
  { value: 'ad_asc', label: 'Ad Soyad (A-Z)' },
  { value: 'ad_desc', label: 'Ad Soyad (Z-A)' },
  { value: 'sehir_asc', label: 'Şehir (A-Z)' },
  { value: 'sehir_desc', label: 'Şehir (Z-A)' },
  { value: 'kan_grubu_asc', label: 'Kan Grubu (A-Z)' },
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

function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function BagiscilarPage() {
  const { user, isAdmin } = useAuth();

  const [bagiscilar, setBagiscilar] = useState([]);
  const [kanGruplari, setKanGruplari] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  // Filtre ve sıralama state'leri
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [sehirInput, setSehirInput] = useState('');
  const [debouncedSehir, setDebouncedSehir] = useState('');
  const [kanGrubuFilter, setKanGrubuFilter] = useState('');
  const [aktifFilter, setAktifFilter] = useState('');
  const [sort, setSort] = useState('yeni');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Genel yükleme ve bildirim state'leri
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Ekle / Düzenle modal state'leri
  const [formOpen, setFormOpen] = useState(false);
  const [editingBagisci, setEditingBagisci] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Detay modal state'leri
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [detailData, setDetailData] = useState(null);

  // Silme onay modal state'leri
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Arama ve şehir alanları için 300ms debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSehir(sehirInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [sehirInput]);

  // Kan grupları referans listesini bir kez çek
  useEffect(() => {
    let active = true;
    api
      .get('/kan-gruplari')
      .then((res) => {
        if (!active) return;
        setKanGruplari(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch(() => {
        if (!active) return;
        setKanGruplari([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchBagiscilar = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = {
      page,
      limit,
      sort,
    };
    if (debouncedQ) params.q = debouncedQ;
    if (debouncedSehir) params.sehir = debouncedSehir;
    if (kanGrubuFilter) params.kan_grubu_id = kanGrubuFilter;
    if (aktifFilter) params.aktif = aktifFilter;

    try {
      const res = await api.get('/bagiscilar', { params });
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      const meta = res.data?.pagination || {};
      setBagiscilar(rows);
      setPagination({
        page: Number(meta.page) || page,
        limit: Number(meta.limit) || limit,
        total: Number(meta.total) || rows.length,
        totalPages: Math.max(1, Number(meta.totalPages) || 1),
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Bağışçılar listelenirken bir hata oluştu.'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, sort, debouncedQ, debouncedSehir, kanGrubuFilter, aktifFilter]);

  useEffect(() => {
    fetchBagiscilar();
  }, [fetchBagiscilar]);

  // Açık modalı Escape ile kapat
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
        setDeleteError('');
      } else if (formOpen && !saving) {
        setFormOpen(false);
      } else if (detailOpen) {
        setDetailOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, deleting, formOpen, saving, detailOpen]);

  const canEdit = (row) => isAdmin || Number(row?.user_id) === Number(user?.id);

  const hasActiveFilters = Boolean(
    searchInput || sehirInput || kanGrubuFilter || aktifFilter || sort !== 'yeni'
  );

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQ('');
    setSehirInput('');
    setDebouncedSehir('');
    setKanGrubuFilter('');
    setAktifFilter('');
    setSort('yeni');
    setPage(1);
  };

  const showSuccess = (message) => {
    setFeedback({ type: 'success', message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const openCreateModal = () => {
    setEditingBagisci(null);
    setForm({
      ...INITIAL_FORM,
      kan_grubu_id: kanGruplari[0]?.id ? String(kanGruplari[0].id) : '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (row) => {
    setEditingBagisci(row);
    setForm({
      ad_soyad: row.ad_soyad || '',
      email: row.email || '',
      telefon: row.telefon || '',
      dogum_tarihi: toDateInputValue(row.dogum_tarihi),
      sehir: row.sehir || '',
      kan_grubu_id: row.kan_grubu_id ? String(row.kan_grubu_id) : '',
      aktif: row.aktif !== false,
      notlar: row.notlar || '',
    });
    setFormError('');
    setFormOpen(true);
  };

  const openDetailModal = async (row) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError('');
    setDetailData(null);

    try {
      const res = await api.get(`/bagiscilar/${row.id}`);
      setDetailData(res.data?.data || res.data || null);
    } catch (err) {
      setDetailError(getApiErrorMessage(err, 'Bağışçı detayı alınamadı.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (form.ad_soyad.trim().length < 2) {
      setFormError('Ad soyad en az 2 karakter olmalıdır.');
      return;
    }
    if (!form.email.trim()) {
      setFormError('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }
    if (form.telefon.trim().length < 7) {
      setFormError('Telefon numarası en az 7 karakter olmalıdır.');
      return;
    }
    if (!form.dogum_tarihi) {
      setFormError('Doğum tarihi zorunludur.');
      return;
    }
    if (form.sehir.trim().length < 2) {
      setFormError('Şehir adı en az 2 karakter olmalıdır.');
      return;
    }
    if (!form.kan_grubu_id) {
      setFormError('Lütfen bir kan grubu seçin.');
      return;
    }

    const payload = {
      ad_soyad: form.ad_soyad.trim(),
      email: form.email.trim(),
      telefon: form.telefon.trim(),
      dogum_tarihi: form.dogum_tarihi,
      sehir: form.sehir.trim(),
      kan_grubu_id: Number(form.kan_grubu_id),
      aktif: Boolean(form.aktif),
      notlar: form.notlar.trim() ? form.notlar.trim() : null,
    };

    setSaving(true);
    try {
      if (editingBagisci) {
        await api.put(`/bagiscilar/${editingBagisci.id}`, payload);
        showSuccess(`${payload.ad_soyad} güncellendi.`);
      } else {
        await api.post('/bagiscilar', payload);
        showSuccess(`${payload.ad_soyad} bağışçı olarak eklendi.`);
        setPage(1);
      }
      setFormOpen(false);
      await fetchBagiscilar();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Bağışçı kaydedilemedi.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');

    try {
      await api.delete(`/bagiscilar/${deleteTarget.id}`);
      const deletedName = deleteTarget.ad_soyad;
      setDeleteTarget(null);
      showSuccess(`${deletedName} silindi.`);

      if (bagiscilar.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await fetchBagiscilar();
      }
    } catch (err) {
      setDeleteError(
        getApiErrorMessage(
          err,
          'Bağışçı silinemedi. İlişkili bağış kayıtları olabilir.'
        )
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Üst Başlık ve Ekle Butonu */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Gönüllü Bağışçılar</h2>
          <p className="mt-1 text-sm text-slate-600">
            Kayıtlı bağışçıları arayın, kan grubuna ve şehre göre filtreleyin veya yeni
            gönüllü ekleyin.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchBagiscilar}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            title="Listeyi yenile"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Yenile</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Yeni Bağışçı
          </button>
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
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ad, e-posta, telefon veya kan grubu ara..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={kanGrubuFilter}
              onChange={(e) => {
                setKanGrubuFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Kan grubu filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Tüm Kan Grupları</option>
              {kanGruplari.map((kg) => (
                <option key={kg.id} value={kg.id}>
                  {kg.kod}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <input
              type="text"
              value={sehirInput}
              onChange={(e) => setSehirInput(e.target.value)}
              placeholder="Şehir..."
              aria-label="Şehir filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={aktifFilter}
              onChange={(e) => {
                setAktifFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Durum filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Tüm Durumlar</option>
              <option value="true">Aktif</option>
              <option value="false">Pasif</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sıralama"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Toplam <strong className="text-slate-700">{pagination.total}</strong> bağışçı
            bulundu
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

      {/* Hata Durumu */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Liste Tablosu */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-red-600" />
            <span className="text-sm font-medium">Bağışçılar yükleniyor...</span>
          </div>
        ) : bagiscilar.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Users className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              Gösterilecek bağışçı bulunamadı
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilters
                ? 'Arama veya filtre kriterlerinizi değiştirmeyi deneyin.'
                : 'İlk gönüllü kaydını eklemek için "Yeni Bağışçı" butonunu kullanın.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Bağışçı</th>
                  <th className="px-5 py-3.5">Kan Grubu</th>
                  <th className="px-5 py-3.5">Telefon</th>
                  <th className="px-5 py-3.5">Şehir</th>
                  <th className="px-5 py-3.5">Durum</th>
                  <th className="px-5 py-3.5 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bagiscilar.map((row) => {
                  const editable = canEdit(row);
                  const isOwn = Number(row.user_id) === Number(user?.id);
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900">{row.ad_soyad}</p>
                          {isOwn && !isAdmin && (
                            <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200">
                              Sizin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{row.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 border border-red-100">
                          <Droplet className="h-3 w-3 fill-current" />
                          {row.kan_grubu_kod || '-'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{row.telefon || '-'}</td>
                      <td className="px-5 py-3.5 text-slate-600">{row.sehir || '-'}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            row.aktif
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {row.aktif ? 'Aktif' : 'Pasif'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetailModal(row)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                            title="Detay ve bağış geçmişi"
                            aria-label="Detay"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {editable && (
                            <button
                              type="button"
                              onClick={() => openEditModal(row)}
                              className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                              title="Düzenle"
                              aria-label="Düzenle"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                          {isAdmin && (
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
                          )}
                        </div>
                      </td>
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
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingBagisci ? 'Bağışçı Bilgilerini Düzenle' : 'Yeni Bağışçı Ekle'}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Ad Soyad *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.ad_soyad}
                    onChange={(e) => setForm({ ...form, ad_soyad: e.target.value })}
                    placeholder="Örn. Mehmet Demir"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    E-posta *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="mehmet@ornek.local"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Telefon *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.telefon}
                    onChange={(e) => setForm({ ...form, telefon: e.target.value })}
                    placeholder="05551112233"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Doğum Tarihi *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.dogum_tarihi}
                    onChange={(e) => setForm({ ...form, dogum_tarihi: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Kan Grubu *
                  </label>
                  <select
                    required
                    value={form.kan_grubu_id}
                    onChange={(e) => setForm({ ...form, kan_grubu_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  >
                    <option value="">Seçiniz</option>
                    {kanGruplari.map((kg) => (
                      <option key={kg.id} value={kg.id}>
                        {kg.kod} — {kg.aciklama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Şehir *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.sehir}
                    onChange={(e) => setForm({ ...form, sehir: e.target.value })}
                    placeholder="Örn. Tekirdağ"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Notlar
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={form.notlar}
                    onChange={(e) => setForm({ ...form, notlar: e.target.value })}
                    placeholder="Uygunluk durumu veya ek açıklamalar (isteğe bağlı)..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                    <input
                      type="checkbox"
                      checked={form.aktif}
                      onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Bağışçı aktif (çağrılabilir durumda)
                    </span>
                  </label>
                </div>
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
                  {editingBagisci ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detay ve Bağış Geçmişi Modal */}
      {detailOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setDetailOpen(false)}
          />
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                Bağışçı Detayı ve Geçmişi
              </h3>
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-5">
              {detailLoading ? (
                <div className="flex items-center justify-center gap-3 py-12 text-slate-600">
                  <Loader2 className="h-5 w-5 animate-spin text-red-600" />
                  <span className="text-sm font-medium">Detaylar yükleniyor...</span>
                </div>
              ) : detailError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {detailError}
                </div>
              ) : detailData ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900">
                        {detailData.ad_soyad}
                      </h4>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {detailData.email}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {detailData.telefon}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {detailData.sehir}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1 text-sm font-bold text-red-700 border border-red-100">
                        <Droplet className="h-3.5 w-3.5 fill-current" />
                        {detailData.kan_grubu_kod || '-'}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          detailData.aktif
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {detailData.aktif ? 'Aktif' : 'Pasif'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl border border-slate-100 p-3">
                      <p className="text-slate-500">Doğum Tarihi</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {formatDate(detailData.dogum_tarihi)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 p-3">
                      <p className="text-slate-500">Kayıt Tarihi</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {formatDateTime(detailData.created_at)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 p-3">
                      <p className="text-slate-500">Son Güncelleme</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {formatDateTime(detailData.updated_at)}
                      </p>
                    </div>
                  </div>

                  {detailData.notlar && (
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <p className="text-xs font-semibold text-slate-500 mb-1">Notlar</p>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {detailData.notlar}
                      </p>
                    </div>
                  )}

                  <div>
                    <h5 className="mb-2.5 text-sm font-semibold text-slate-900">
                      Bağış Geçmişi ({detailData.bagis_gecmisi?.length || 0})
                    </h5>
                    {!detailData.bagis_gecmisi ||
                    detailData.bagis_gecmisi.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                        Bu bağışçıya ait henüz bir bağış kaydı yok.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {detailData.bagis_gecmisi.map((item) => {
                          const meta = STATUS_META[item.durum] || {
                            label: item.durum || '-',
                            badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
                          };
                          return (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                            >
                              <div>
                                <p className="font-medium text-slate-900">
                                  {item.bagis_noktasi_ad || '-'}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {formatDate(item.bagis_tarihi)}
                                  {item.miktar_ml ? ` • ${item.miktar_ml} ml` : ''}
                                  {item.aciklama ? ` • ${item.aciklama}` : ''}
                                </p>
                              </div>
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-3.5">
              {detailData && canEdit(detailData) && (
                <button
                  type="button"
                  onClick={() => {
                    const current = detailData;
                    setDetailOpen(false);
                    openEditModal(current);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Düzenle
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Kapat
              </button>
            </div>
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
            <h3 className="text-base font-bold text-slate-900">Bağışçıyı Sil</h3>
            <p className="mt-2 text-sm text-slate-600">
              <strong className="text-slate-900">{deleteTarget.ad_soyad}</strong> adlı
              bağışçı kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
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