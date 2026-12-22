# Michelangelo's Board Game Cafe

**BLM4581 Ağ Tabanlı Teknolojiler ve Uygulamaları** dersi (2026–2027 Güz Yarıyılı) kapsamında ASP.NET Core Razor Pages, PostgreSQL ve RESTful Web API kullanılarak geliştirilmiş kutu oyunu kafesi yönetim ve rezervasyon web portalıdır.

## Grup Üyeleri
- **Eren ÖZÜNLÜ** (`23290902`) — [github.com/Xhershuss](https://github.com/Xhershuss)
- **Alper ÖZTURAN** (`23291491`) — [github.com/Alperzturan](https://github.com/Alperzturan)

---

## Temel Özellikler
- **Oyun Kataloğu & Filtreleme:** Kutu oyunlarını kategori, oyuncu sayısı ve ada göre arama/filtreleme ve detay sayfaları.
- **Harici API Entegrasyonu (Wikipedia / Wikidata & Çeviri):** Oyun açıklamaları, kapak görselleri, oyuncu sayıları ve oyun süreleri Wikipedia/Wikidata API üzerinden çekilir; İngilizce içerikler MyMemory Translation API ile Türkçeye çevrilir.
- **Masa & Oyun Rezervasyon Sistemi:** Tarih, saat aralığı ve kişi sayısına göre müsait masa sorgulama; masa ve oyun stoğu çakışma kontrolü; `Rezervasyonlarım` ekranı.
- **Canlı Müsaitlik Önizleme & Bildirimler:** API uç noktalarıyla entegre dinamik masa/oyun müsaitlik önizlemesi ve toast bildirimleri.
- **Gamemaster Yönetim Paneli:** Çalışan (`Employee`) rolü için rezervasyon onay/iptal, oyun stoğu/katalog yönetimi, Wikipedia'dan oyun içe aktarma ve masa kapasite/durum yönetimi.
- **Kendi Yazılan RESTful Web API & Swagger UI:** `BoardGames`, `Reservations` ve `CafeTables` varlıkları için CRUD uç noktaları ve Swagger dokümantasyonu.

---

## Kullanılan Teknolojiler
- **Backend:** ASP.NET Core Razor Pages & Web API (`.NET 10.0`), Entity Framework Core (Code-First & Migrations), Npgsql (`PostgreSQL`), ASP.NET Core Identity, Swashbuckle (Swagger / OpenAPI), `dotenv.net`
- **Frontend:** Razor Pages (`.cshtml`), Bootstrap 5 (Responsive), HTML5 / CSS3 / JavaScript, jQuery Validation
- **Harici API'ler:** Wikipedia MediaWiki REST & Action API, Wikidata API, MyMemory Translation API

---

## Kullanıcı Rolleri
- **Member (Müşteri):** Katalog inceleme, kayıt/giriş, profil görüntüleme, rezervasyon oluşturma ve kendi rezervasyonlarını yönetme/iptal etme.
- **Employee (Gamemaster / Çalışan):** Tüm müşteri yetkilerine ek olarak Gamemaster Yönetim Paneli (`/YonetimPaneli`) üzerinden rezervasyon onay/iptal, oyun ve stok yönetimi, Wikipedia'dan oyun içe aktarma ve masa yönetimi.

---

## Kurulum ve Çalıştırma

### Gereksinimler
- [.NET 10.0 SDK](https://dotnet.microsoft.com/download)
- [PostgreSQL](https://www.postgresql.org/download/)
- (İsteğe bağlı) `dotnet-ef` aracı:
  ```bash
  dotnet tool install --global dotnet-ef
  ```

### 1. Depoyu Klonlayın
```bash
git clone https://github.com/Alperzturan/AgTabanliTeknolojilerveUygulamalariProje.git
cd AgTabanliTeknolojilerveUygulamalariProje
```

### 2. Ortam Değişkenlerini (`.env`) Ayarlayın
Proje kök dizinindeki `.env.example` dosyasını `.env` olarak kopyalayın ve kendi değerlerinizi girin:

```env
DB_CONNECTION=Host=localhost;Port=5432;Database=michelangelo_cafe;Username=postgres;Password=sifreniz
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=guclu_bir_sifre
ADMIN_FULLNAME=Gamemaster Admin
```

> **Not:** `ADMIN_EMAIL` ve `ADMIN_PASSWORD` tanımlanmazsa uygulama ilk çalıştırmada varsayılan bir yönetici hesabı oluşturmaz ve logda uyarı verir.

### 3. Bağımlılıkları Yükleyin ve Veritabanını Güncelleyin
```bash
dotnet restore
dotnet ef database update
```

### 4. Uygulamayı Çalıştırın
```bash
dotnet run
```

İlk çalıştırmada `DbInitializer`, rolleri (`Member`, `Employee`), `.env` tanımlıysa yönetici hesabını, örnek kategorileri, masaları ve Wikipedia API üzerinden zenginleştirilmiş başlangıç oyun kataloğunu otomatik olarak ekler.

---

## Erişim Adresleri
- **HTTP:** `http://localhost:5069`
- **HTTPS:** `https://localhost:7171`
- **Swagger UI (yalnızca `Development` ortamında):** `http://localhost:5069/swagger`

---

## RESTful Web API Uç Noktaları

| Kaynak | Metot | Yol | Yetki | Açıklama |
|---|---|---|---|---|
| BoardGames | `GET` | `/api/BoardGames` | Herkes | Oyunları listeler (`categoryId`, `search`, `players`) |
| BoardGames | `GET` | `/api/BoardGames/{id}` | Herkes | Tekil oyun bilgisini döner |
| BoardGames | `POST` | `/api/BoardGames` | `Employee` | Yeni kutu oyunu ekler |
| BoardGames | `POST` | `/api/BoardGames/import-wiki` | `Employee` | Wikipedia/Wikidata'dan oyun çeker ve ekler |
| BoardGames | `PUT` | `/api/BoardGames/{id}` | `Employee` | Oyun bilgilerini ve stoğunu günceller |
| BoardGames | `DELETE` | `/api/BoardGames/{id}` | `Employee` | Oyunu katalogdan siler |
| Reservations | `GET` | `/api/Reservations/availability` | Herkes | Tarih/saat/kişi sayısına göre müsait masa ve oyunları döner |
| Reservations | `GET` | `/api/Reservations` | Giriş yapmış | Kullanıcının kendi (veya çalışanın tüm) rezervasyonlarını listeler |
| Reservations | `GET` | `/api/Reservations/{id}` | Sahibi / `Employee` | Tekil rezervasyon detayı |
| Reservations | `POST` | `/api/Reservations` | Giriş yapmış | Çakışma kontrolü ile yeni rezervasyon oluşturur |
| Reservations | `PUT` | `/api/Reservations/{id}` | Sahibi / `Employee` | Rezervasyon notu veya durumunu günceller |
| Reservations | `DELETE` | `/api/Reservations/{id}` | Sahibi / `Employee` | Müşteri için iptal, çalışan için kalıcı silme |
| CafeTables | `GET` | `/api/CafeTables` | `Employee` | Masaları listeler |
| CafeTables | `GET` | `/api/CafeTables/{id}` | `Employee` | Tekil masa bilgisi |
| CafeTables | `POST` | `/api/CafeTables` | `Employee` | Yeni masa ekler |
| CafeTables | `PUT` | `/api/CafeTables/{id}` | `Employee` | Masa kapasitesini/durumunu günceller |
| CafeTables | `PATCH` | `/api/CafeTables/{id}/toggle` | `Employee` | Masa aktif/pasif durumunu değiştirir |

---

## Güvenlik ve Yapılandırma Notları
- `.env` dosyası `.gitignore` içinde yer alır ve asla repoya eklenmemelidir.
- `appsettings.json` içinde veritabanı bağlantı dizesi boş bırakılmıştır; alternatif olarak .NET `User Secrets` (`ConnectionStrings:DefaultConnection`) kullanılabilir.
- Swagger UI yalnızca `Development` ortamında aktiftir.
- Parola politikası: en az 6 karakter ve en az 1 rakam (`Program.cs`).
