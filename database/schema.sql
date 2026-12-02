SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    ad_soyad VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS kan_gruplari (
    id SERIAL PRIMARY KEY,
    kod VARCHAR(5) NOT NULL UNIQUE,
    aciklama VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS bagis_noktalari (
    id SERIAL PRIMARY KEY,
    ad VARCHAR(150) NOT NULL,
    sehir VARCHAR(80) NOT NULL,
    ilce VARCHAR(80) NOT NULL,
    adres TEXT NOT NULL,
    telefon VARCHAR(25),
    calisma_saatleri VARCHAR(100),
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_bagis_noktasi_ad_sehir UNIQUE (ad, sehir)
);

CREATE TABLE IF NOT EXISTS bagiscilar (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    ad_soyad VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    telefon VARCHAR(25) NOT NULL,
    dogum_tarihi DATE NOT NULL,
    sehir VARCHAR(80) NOT NULL,
    kan_grubu_id INTEGER NOT NULL REFERENCES kan_gruplari(id) ON DELETE RESTRICT,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    notlar TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bagis_kayitlari (
    id SERIAL PRIMARY KEY,
    bagisci_id INTEGER NOT NULL REFERENCES bagiscilar(id) ON DELETE CASCADE,
    bagis_noktasi_id INTEGER NOT NULL REFERENCES bagis_noktalari(id) ON DELETE RESTRICT,
    bagis_tarihi DATE NOT NULL,
    miktar_ml INTEGER NOT NULL DEFAULT 450 CHECK (miktar_ml BETWEEN 200 AND 600),
    durum VARCHAR(20) NOT NULL DEFAULT 'tamamlandi' CHECK (durum IN ('planlandi', 'tamamlandi', 'iptal')),
    aciklama TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bagiscilar_kan_grubu_id ON bagiscilar(kan_grubu_id);
CREATE INDEX IF NOT EXISTS idx_bagiscilar_sehir ON bagiscilar(sehir);
CREATE INDEX IF NOT EXISTS idx_bagiscilar_user_id ON bagiscilar(user_id);
CREATE INDEX IF NOT EXISTS idx_bagis_kayitlari_bagisci_id ON bagis_kayitlari(bagisci_id);
CREATE INDEX IF NOT EXISTS idx_bagis_kayitlari_nokta_id ON bagis_kayitlari(bagis_noktasi_id);
CREATE INDEX IF NOT EXISTS idx_bagis_kayitlari_tarih ON bagis_kayitlari(bagis_tarihi);
