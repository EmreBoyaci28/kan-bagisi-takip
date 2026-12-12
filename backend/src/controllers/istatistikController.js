const pool = require('../config/db');

async function getIstatistikler(req, res, next) {
  try {
    const [
      ozetResult,
      kanGrubuResult,
      durumResult,
      sehirResult,
      sonBagislarResult,
    ] = await Promise.all([
      pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM bagiscilar) AS toplam_bagisci,
          (SELECT COUNT(*)::int FROM bagiscilar WHERE aktif = true) AS aktif_bagisci,
          (SELECT COUNT(*)::int FROM bagis_noktalari) AS toplam_bagis_noktasi,
          (SELECT COUNT(*)::int FROM bagis_noktalari WHERE aktif = true) AS aktif_bagis_noktasi,
          (SELECT COUNT(*)::int FROM bagis_kayitlari) AS toplam_bagis_kaydi,
          (SELECT COUNT(*)::int FROM bagis_kayitlari WHERE durum = 'tamamlandi') AS tamamlanan_bagis,
          (SELECT COUNT(*)::int FROM bagis_kayitlari WHERE durum = 'planlandi') AS planlanan_bagis,
          (SELECT COUNT(*)::int FROM bagis_kayitlari WHERE durum = 'iptal') AS iptal_bagis,
          (SELECT COALESCE(SUM(miktar_ml), 0)::int FROM bagis_kayitlari WHERE durum = 'tamamlandi') AS toplam_miktar_ml
      `),
      pool.query(`
        SELECT
          kg.id,
          kg.kod,
          kg.aciklama,
          COUNT(b.id)::int AS bagisci_sayisi,
          COUNT(b.id) FILTER (WHERE b.aktif = true)::int AS aktif_bagisci_sayisi
        FROM kan_gruplari kg
        LEFT JOIN bagiscilar b ON b.kan_grubu_id = kg.id
        GROUP BY kg.id, kg.kod, kg.aciklama
        ORDER BY kg.id ASC
      `),
      pool.query(`
        SELECT durum, COUNT(*)::int AS adet
        FROM bagis_kayitlari
        GROUP BY durum
        ORDER BY durum ASC
      `),
      pool.query(`
        SELECT sehir, COUNT(*)::int AS bagisci_sayisi
        FROM bagiscilar
        GROUP BY sehir
        ORDER BY bagisci_sayisi DESC, sehir ASC
        LIMIT 6
      `),
      pool.query(`
        SELECT
          bk.id,
          bk.bagisci_id,
          b.ad_soyad AS bagisci_ad_soyad,
          kg.kod AS kan_grubu_kod,
          bk.bagis_noktasi_id,
          bn.ad AS bagis_noktasi_ad,
          bn.sehir AS bagis_noktasi_sehir,
          bk.bagis_tarihi,
          bk.miktar_ml,
          bk.durum
        FROM bagis_kayitlari bk
        LEFT JOIN bagiscilar b ON b.id = bk.bagisci_id
        LEFT JOIN kan_gruplari kg ON kg.id = b.kan_grubu_id
        LEFT JOIN bagis_noktalari bn ON bn.id = bk.bagis_noktasi_id
        ORDER BY bk.bagis_tarihi DESC, bk.id DESC
        LIMIT 5
      `),
    ]);

    return res.status(200).json({
      data: {
        ozet: ozetResult.rows[0],
        kan_grubu_dagilimi: kanGrubuResult.rows,
        durum_dagilimi: durumResult.rows,
        sehir_dagilimi: sehirResult.rows,
        son_bagislar: sonBagislarResult.rows,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getIstatistikler,
};