SET client_encoding = 'UTF8';

INSERT INTO kan_gruplari (kod, aciklama) VALUES
    ('A+', 'A Rh Pozitif'),
    ('A-', 'A Rh Negatif'),
    ('B+', 'B Rh Pozitif'),
    ('B-', 'B Rh Negatif'),
    ('AB+', 'AB Rh Pozitif'),
    ('AB-', 'AB Rh Negatif'),
    ('0+', '0 Rh Pozitif'),
    ('0-', '0 Rh Negatif (Genel Verici)')
ON CONFLICT (kod) DO NOTHING;

INSERT INTO bagis_noktalari (ad, sehir, ilce, adres, telefon, calisma_saatleri) VALUES
    ('Merkez Kan Bağış Birimi', 'İstanbul', 'Şişli', 'Büyükdere Cad. No: 42', '02125550101', '09:00 - 18:00'),
    ('Anadolu Yakası Mobil Nokta', 'İstanbul', 'Kadıköy', 'Söğütlüçeşme Cad. No: 18', '02165550102', '10:00 - 19:00'),
    ('Kızılay Meydan Bağış Merkezi', 'Ankara', 'Çankaya', 'Atatürk Bulvarı No: 85', '03125550103', '09:00 - 18:30'),
    ('Alsancak Kan Merkezi', 'İzmir', 'Konak', 'Talatpaşa Bulvarı No: 24', '02325550104', '09:00 - 17:30'),
    ('Nilüfer Toplum Sağlık Noktası', 'Bursa', 'Nilüfer', 'Fatih Sultan Mehmet Bulv. No: 11', '02245550105', '09:30 - 17:30')
ON CONFLICT (ad, sehir) DO NOTHING;

INSERT INTO bagiscilar (ad_soyad, email, telefon, dogum_tarihi, sehir, kan_grubu_id, notlar)
SELECT v.ad_soyad, v.email, v.telefon, v.dogum_tarihi, v.sehir, kg.id, v.notlar
FROM (VALUES
    ('Ayşe Yılmaz', 'ayse.yilmaz@ornek.com', '05320000101', DATE '1998-04-12', 'İstanbul', 'A+', 'Düzenli bağışçı'),
    ('Mehmet Kaya', 'mehmet.kaya@ornek.com', '05320000102', DATE '1995-09-23', 'İstanbul', '0+', 'Hafta sonu uygun'),
    ('Zeynep Demir', 'zeynep.demir@ornek.com', '05320000103', DATE '2001-01-17', 'Ankara', '0-', 'Acil çağrı listesinde'),
    ('Can Öztürk', 'can.ozturk@ornek.com', '05320000104', DATE '1993-07-05', 'İzmir', 'B+', 'Sabah saatlerini tercih eder'),
    ('Elif Şahin', 'elif.sahin@ornek.com', '05320000105', DATE '1999-11-30', 'Bursa', 'AB+', 'İlk bağışını tamamladı'),
    ('Burak Çelik', 'burak.celik@ornek.com', '05320000106', DATE '1996-03-14', 'İstanbul', 'A-', 'Düzenli takip'),
    ('Selin Aydın', 'selin.aydin@ornek.com', '05320000107', DATE '2000-06-08', 'Ankara', 'B-', 'Öğleden sonra uygun'),
    ('Emre Arslan', 'emre.arslan@ornek.com', '05320000108', DATE '1997-12-19', 'İzmir', '0+', 'Mobil noktaya gelebilir'),
    ('Deniz Koç', 'deniz.koc@ornek.com', '05320000109', DATE '1994-05-25', 'İstanbul', 'A+', 'Hatırlatma SMS ister'),
    ('Mert Yıldız', 'mert.yildiz@ornek.com', '05320000110', DATE '2002-08-03', 'Bursa', 'AB-', 'Nadir grup gönüllüsü'),
    ('Ece Özkan', 'ece.ozkan@ornek.com', '05320000111', DATE '1998-10-11', 'Ankara', '0-', 'Düzenli bağışçı'),
    ('Kaan Doğan', 'kaan.dogan@ornek.com', '05320000112', DATE '1992-02-28', 'İzmir', 'B+', 'Telefonla bilgilendirilsin')
) AS v(ad_soyad, email, telefon, dogum_tarihi, sehir, kan_kodu, notlar)
JOIN kan_gruplari kg ON kg.kod = v.kan_kodu
ON CONFLICT (email) DO NOTHING;

INSERT INTO bagis_kayitlari (bagisci_id, bagis_noktasi_id, bagis_tarihi, miktar_ml, durum, aciklama)
SELECT b.id, n.id, v.bagis_tarihi, v.miktar_ml, v.durum, v.aciklama
FROM (VALUES
    ('ayse.yilmaz@ornek.com', 'Merkez Kan Bağış Birimi', DATE '2026-06-15', 450, 'tamamlandi', 'Sorunsuz tam kan bağışı'),
    ('ayse.yilmaz@ornek.com', 'Anadolu Yakası Mobil Nokta', DATE '2026-11-10', 450, 'tamamlandi', 'İkinci bağış tamamlandı'),
    ('mehmet.kaya@ornek.com', 'Merkez Kan Bağış Birimi', DATE '2026-08-02', 450, 'tamamlandi', 'Rutin bağış'),
    ('zeynep.demir@ornek.com', 'Kızılay Meydan Bağış Merkezi', DATE '2026-12-01', 450, 'tamamlandi', 'Acil ihtiyaç çağrısı'),
    ('can.ozturk@ornek.com', 'Alsancak Kan Merkezi', DATE '2026-07-20', 450, 'tamamlandi', 'Tam kan bağışı'),
    ('elif.sahin@ornek.com', 'Nilüfer Toplum Sağlık Noktası', DATE '2026-09-05', 450, 'tamamlandi', 'İlk bağış'),
    ('burak.celik@ornek.com', 'Anadolu Yakası Mobil Nokta', DATE '2026-10-25', 450, 'tamamlandi', 'Rutin kontrol sonrası bağış'),
    ('selin.aydin@ornek.com', 'Kızılay Meydan Bağış Merkezi', DATE '2026-05-12', 450, 'tamamlandi', 'Tam kan bağışı'),
    ('emre.arslan@ornek.com', 'Alsancak Kan Merkezi', DATE '2026-12-28', 450, 'planlandi', 'Randevulu bağış planı'),
    ('deniz.koc@ornek.com', 'Merkez Kan Bağış Birimi', DATE '2026-10-02', 450, 'iptal', 'Bağışçı erteleme talep etti')
) AS v(email, nokta_adi, bagis_tarihi, miktar_ml, durum, aciklama)
JOIN bagiscilar b ON b.email = v.email
JOIN bagis_noktalari n ON n.ad = v.nokta_adi
WHERE NOT EXISTS (
    SELECT 1 FROM bagis_kayitlari bk
    WHERE bk.bagisci_id = b.id AND bk.bagis_tarihi = v.bagis_tarihi
);