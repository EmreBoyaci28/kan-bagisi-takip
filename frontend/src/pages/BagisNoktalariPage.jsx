import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const INITIAL_FORM = {
  ad: '',
  sehir: '',
  ilce: '',
  adres: '',
  telefon: '',
  calisma_saatleri: '',
  aktif: true,
};

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function BagisNoktalariPage() {
  const { isAdmin } = useAuth();

  const [noktalar, setNoktalar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Filtre state'leri
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [sehirInput, setSehirInput] = useState('');
  const [debouncedSehir, setDebouncedSehir] = useState('');
  const [aktifFilter, setAktifFilter] = useState('');

  // Ekle / Düzenle modal state'leri
  const [formOpen, setFormOpen] = useState(false);
  const [editingNokta, setEditingNokta] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Silme onay modal state'leri
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Arama ve şehir filtreleri için 300ms debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSehir(sehirInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [sehirInput]);

  const fetchNoktalar = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = {};
    if (debouncedQ) params.q = debouncedQ;
    if (debouncedSehir) params.sehir = debouncedSehir;
    if (aktifFilter) params.aktif = aktifFilter;

    try {
      const res = await api.get('/bagis-noktalari', { params });
      const rows = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
          : [];
      setNoktalar(rows);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Bağış noktaları listelenirken bir hata oluştu.')
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, debouncedSehir, aktifFilter]);

  useEffect(() => {
    fetchNoktalar();
  }, [fetchNoktalar]);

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

  const hasActiveFilters = Boolean(searchInput || sehirInput || aktifFilter);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQ('');
    setSehirInput('');
    setDebouncedSehir('');
    setAktifFilter('');
  };

  const showSuccess = (message) => {
    setFeedback({ type: 'success', message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const openCreateModal = () => {
    setEditingNokta(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (row) => {
    setEditingNokta(row);
    setForm({
      ad: row.ad || '',
      sehir: row.sehir || '',
      ilce: row.ilce || '',
      adres: row.adres || '',
      telefon: row.telefon || '',
      calisma_saatleri: row.calisma_saatleri || '',
      aktif: row.aktif !== false,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (form.ad.trim().length < 2) {
      setFormError('Bağış noktası adı en az 2 karakter olmalıdır.');
      return;
    }
    if (form.sehir.trim().length < 2) {
      setFormError('Şehir adı en az 2 karakter olmalıdır.');
      return;
    }
    if (form.ilce.trim().length < 2) {
      setFormError('İlçe adı en az 2 karakter olmalıdır.');
      return;
    }
    if (form.adres.trim().length < 5) {
      setFormError('Adres en az 5 karakter olmalıdır.');
      return;
    }

    const payload = {
      ad: form.ad.trim(),
      sehir: form.sehir.trim(),
      ilce: form.ilce.trim(),
      adres: form.adres.trim(),
      telefon: form.telefon.trim() ? form.telefon.trim() : null,
      calisma_saatleri: form.calisma_saatleri.trim()
        ? form.calisma_saatleri.trim()
        : null,
      aktif: Boolean(form.aktif),
    };

    setSaving(true);
    try {
      if (editingNokta) {
        await api.put(`/bagis-noktalari/${editingNokta.id}`, payload);
        showSuccess(`${payload.ad} güncellendi.`);
      } else {
        await api.post('/bagis-noktalari', payload);
        showSuccess(`${payload.ad} eklendi.`);
      }
      setFormOpen(false);
      await fetchNoktalar();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Bağış noktası kaydedilemedi.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');

    try {
      await api.delete(`/bagis-noktalari/${deleteTarget.id}`);
      const deletedName = deleteTarget.ad;
      setDeleteTarget(null);
      showSuccess(`${deletedName} silindi.`);
      await fetchNoktalar();
    } catch (err) {
      setDeleteError(
        getApiErrorMessage(
          err,
          'Bağış noktası silinemedi. Bu merkeze bağlı bağış kayıtları olabilir.'
        )
      );
    } finally {
      setDeleting(false);
    }
  };

  const aktifSayisi = noktalar.filter((n) => n.aktif).length;

  return (
    <div className="space-y-5">
      {/* Üst Başlık */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Bağış Noktaları</h2>
          <p className="mt-1 text-sm text-slate-600">
            Kan bağışı merkezlerini görüntüleyin, şehre ve duruma göre filtreleyin.
            {!isAdmin && ' Ekleme, düzenleme ve silme işlemleri yönetici yetkisi gerektirir.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchNoktalar}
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
              Yeni Nokta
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
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Merkez adı, ilçe veya adres ara..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div className="lg:col-span-3">
            <input
              type="text"
              value={sehirInput}
              onChange={(e) => setSehirInput(e.target.value)}
              placeholder="Şehir filtrele..."
              aria-label="Şehir filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={aktifFilter}
              onChange={(e) => setAktifFilter(e.target.value)}
              aria-label="Durum filtresi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="">Tüm Durumlar</option>
              <option value="true">Sadece Aktif</option>
              <option value="false">Sadece Pasif</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Toplam <strong className="text-slate-700">{noktalar.length}</strong> nokta (
            <strong className="text-emerald-700">{aktifSayisi}</strong> aktif)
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

      {/* Kart Listesi */}
      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-slate-600 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-red-600" />
          <span className="text-sm font-medium">Bağış noktaları yükleniyor...</span>
        </div>
      ) : noktalar.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Building2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-slate-700">
            Gösterilecek bağış noktası bulunamadı
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {hasActiveFilters
              ? 'Arama veya filtre kriterlerinizi değiştirmeyi deneyin.'
              : isAdmin
                ? 'Yeni bir merkez eklemek için "Yeni Nokta" butonunu kullanın.'
                : 'Sistemde henüz kayıtlı bir bağış noktası bulunmuyor.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {noktalar.map((nokta) => (
            <article
              key={nokta.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-slate-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 leading-snug">
                      {nokta.ad}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      {nokta.ilce}, {nokta.sehir}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    nokta.aktif
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {nokta.aktif ? 'Aktif' : 'Pasif'}
                </span>
              </div>

              <div className="mt-4 flex-1 space-y-2.5 text-sm text-slate-600">
                <p className="text-xs leading-relaxed text-slate-600">
                  {nokta.adres}
                </p>

                <div className="flex flex-col gap-1.5 pt-1 text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{nokta.telefon || 'Telefon belirtilmemiş'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{nokta.calisma_saatleri || 'Saat bilgisi yok'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[11px] text-slate-400">
                  Eklenme: {formatDate(nokta.created_at)}
                </span>

                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(nokta)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('');
                        setDeleteTarget(nokta);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Sil
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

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
                {editingNokta ? 'Bağış Noktasını Düzenle' : 'Yeni Bağış Noktası Ekle'}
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
                  Merkez Adı *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={form.ad}
                  onChange={(e) => setForm({ ...form, ad: e.target.value })}
                  placeholder="Örn. Çorlu Kızılay Kan Merkezi"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Şehir *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={form.sehir}
                    onChange={(e) => setForm({ ...form, sehir: e.target.value })}
                    placeholder="Örn. Tekirdağ"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    İlçe *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={form.ilce}
                    onChange={(e) => setForm({ ...form, ilce: e.target.value })}
                    placeholder="Örn. Çorlu"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Açık Adres *
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={255}
                  value={form.adres}
                  onChange={(e) => setForm({ ...form, adres: e.target.value })}
                  placeholder="Cadde, sokak ve kapı numarası..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Telefon
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={form.telefon}
                    onChange={(e) => setForm({ ...form, telefon: e.target.value })}
                    placeholder="0282 000 00 00"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Çalışma Saatleri
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={form.calisma_saatleri}
                    onChange={(e) =>
                      setForm({ ...form, calisma_saatleri: e.target.value })
                    }
                    placeholder="09:00-17:00"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={form.aktif}
                    onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Bağış noktası aktif (hizmet veriyor)
                  </span>
                </label>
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
                  {editingNokta ? 'Güncelle' : 'Kaydet'}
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
              Bağış Noktasını Sil
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              <strong className="text-slate-900">{deleteTarget.ad}</strong> adlı
              merkezi silmek istediğinize emin misiniz? Bu merkeze bağlı bağış kaydı
              varsa silme işlemi engellenecektir.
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