import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ClipboardList,
  Droplets,
  Loader2,
  MapPin,
  RefreshCw,
  Users,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const STATUS_META = {
  tamamlandi: {
    label: 'Tamamlandı',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    barClass: 'bg-emerald-500',
  },
  planlandi: {
    label: 'Planlandı',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    barClass: 'bg-amber-500',
  },
  iptal: {
    label: 'İptal',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    barClass: 'bg-slate-400',
  },
};

function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function getItemCount(item) {
  if (!item) return 0;
  return toNumber(
    item.sayi ?? item.adet ?? item.bagisci_sayisi ?? item.bagis_sayisi ?? item.toplam ?? 0
  );
}

function formatDate(dateValue) {
  if (!dateValue) return '-';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(dateValue).slice(0, 10);
  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const res = await api.get('/istatistikler');
      setStats(res.data?.data || res.data || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'İstatistikler yüklenirken bir hata oluştu.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats(false);
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-red-600" />
          <span className="text-sm font-medium">İstatistikler yükleniyor...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <AlertCircle className="mx-auto mb-3 h-7 w-7 text-red-600" />
        <p className="text-sm font-medium text-red-800">{error}</p>
        <button
          type="button"
          onClick={() => fetchStats(false)}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Tekrar Dene
        </button>
      </div>
    );
  }

  const ozet = stats?.ozet || {};
  const kanGrubuDagilimi = Array.isArray(stats?.kan_grubu_dagilimi)
    ? stats.kan_grubu_dagilimi
    : [];
  const durumDagilimi = Array.isArray(stats?.durum_dagilimi)
    ? stats.durum_dagilimi
    : [];
  const sehirDagilimi = Array.isArray(stats?.sehir_dagilimi)
    ? stats.sehir_dagilimi
    : [];
  const sonBagislar = Array.isArray(stats?.son_bagislar) ? stats.son_bagislar : [];

  const toplamBagisci = toNumber(ozet.toplam_bagisci);
  const aktifBagisci = toNumber(ozet.aktif_bagisci);
  const toplamBagis = toNumber(ozet.toplam_bagis ?? ozet.toplam_bagis_kaydi);
  const tamamlananBagis = toNumber(ozet.tamamlanan_bagis);
  const toplamMiktarMl = toNumber(
    ozet.tamamlanan_miktar_ml ?? ozet.toplam_miktar_ml ?? ozet.toplam_kan_ml
  );
  const aktifNokta = toNumber(
    ozet.aktif_bagis_noktasi ??
      ozet.aktif_nokta ??
      ozet.toplam_bagis_noktasi ??
      ozet.toplam_nokta
  );

  const maxKanSayi = Math.max(1, ...kanGrubuDagilimi.map(getItemCount));
  const toplamDurumSayi = Math.max(
    1,
    durumDagilimi.reduce((acc, item) => acc + getItemCount(item), 0)
  );
  const maxSehirSayi = Math.max(1, ...sehirDagilimi.map(getItemCount));

  const kpiCards = [
    {
      title: 'Toplam Bağışçı',
      value: toplamBagisci.toLocaleString('tr-TR'),
      subtitle: `${aktifBagisci.toLocaleString('tr-TR')} aktif gönüllü`,
      icon: Users,
      iconClass: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Toplam Bağış Kaydı',
      value: toplamBagis.toLocaleString('tr-TR'),
      subtitle: `${tamamlananBagis.toLocaleString('tr-TR')} tamamlanan`,
      icon: ClipboardList,
      iconClass: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Toplanan Kan Hacmi',
      value: `${toplamMiktarMl.toLocaleString('tr-TR')} ml`,
      subtitle: `${(toplamMiktarMl / 1000).toFixed(2)} litre`,
      icon: Droplets,
      iconClass: 'bg-red-50 text-red-600',
    },
    {
      title: 'Bağış Noktaları',
      value: aktifNokta.toLocaleString('tr-TR'),
      subtitle: 'Kayıtlı / aktif merkez',
      icon: MapPin,
      iconClass: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Üst Karşılama */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Hoş geldin, {user?.ad_soyad?.split(' ')[0] || 'Kullanıcı'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Gönüllü bağışçılar, bağış merkezleri ve son bağış hareketlerinin güncel özeti.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchStats(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Yenile
        </button>
      </div>

      {/* KPI Kartları */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map(({ title, value, subtitle, icon: Icon, iconClass }) => (
          <div
            key={title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-500">{title}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
              </div>
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Dağılımlar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kan Grubu Dağılımı */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Kan Grubu Dağılımı</h3>
            <Droplets className="h-4 w-4 text-red-500" />
          </div>
          {kanGrubuDagilimi.length === 0 ? (
            <p className="text-sm text-slate-500">Henüz dağılım verisi yok.</p>
          ) : (
            <div className="space-y-3">
              {kanGrubuDagilimi.map((item, idx) => {
                const count = getItemCount(item);
                const pct = Math.round((count / maxKanSayi) * 100);
                const label = item.kod || item.kan_grubu_kod || item.ad || '-';
                return (
                  <div key={`${label}-${idx}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{label}</span>
                      <span className="text-slate-500">{count} kişi</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-red-500 transition-all duration-300"
                        style={{ width: `${count > 0 ? Math.max(pct, 6) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bağış Durumu Dağılımı */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Bağış Durumu</h3>
            <Activity className="h-4 w-4 text-emerald-500" />
          </div>
          {durumDagilimi.length === 0 ? (
            <p className="text-sm text-slate-500">Henüz bağış kaydı yok.</p>
          ) : (
            <div className="space-y-4">
              {durumDagilimi.map((item, idx) => {
                const count = getItemCount(item);
                const pct = Math.round((count / toplamDurumSayi) * 100);
                const meta = STATUS_META[item.durum] || {
                  label: item.durum || 'Diğer',
                  badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
                  barClass: 'bg-slate-500',
                };
                return (
                  <div key={`${item.durum}-${idx}`} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="font-medium text-slate-600">
                        {count} kayıt (%{pct})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                        style={{ width: `${count > 0 ? Math.max(pct, 5) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Şehir Dağılımı */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Şehir Dağılımı</h3>
            <MapPin className="h-4 w-4 text-amber-500" />
          </div>
          {sehirDagilimi.length === 0 ? (
            <p className="text-sm text-slate-500">Henüz şehir verisi yok.</p>
          ) : (
            <div className="space-y-3">
              {sehirDagilimi.slice(0, 8).map((item, idx) => {
                const count = getItemCount(item);
                const pct = Math.round((count / maxSehirSayi) * 100);
                const city = item.sehir || '-';
                return (
                  <div key={`${city}-${idx}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{city}</span>
                      <span className="text-slate-500">{count} kişi</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-slate-700 transition-all duration-300"
                        style={{ width: `${count > 0 ? Math.max(pct, 6) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Son Bağış Kayıtları */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">Son 5 Bağış Kaydı</h3>
          <Link
            to="/bagis-kayitlari"
            className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
          >
            Tümünü gör
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {sonBagislar.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            Henüz kayıtlı bağış bulunmuyor.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Bağışçı</th>
                  <th className="px-5 py-3">Kan Grubu</th>
                  <th className="px-5 py-3">Bağış Noktası</th>
                  <th className="px-5 py-3">Tarih</th>
                  <th className="px-5 py-3">Miktar</th>
                  <th className="px-5 py-3">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sonBagislar.map((item) => {
                  const meta = STATUS_META[item.durum] || {
                    label: item.durum || '-',
                    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {item.bagisci_ad_soyad || '-'}
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex rounded-lg bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                          {item.kan_grubu_kod || '-'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {item.bagis_noktasi_ad || '-'}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {formatDate(item.bagis_tarihi)}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-700">
                        {item.miktar_ml ? `${item.miktar_ml} ml` : '-'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}