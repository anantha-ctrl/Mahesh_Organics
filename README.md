# 🌿 Mahesh Organics

E-commerce website for **Mahesh Organics**, a brand of traditional **wood-pressed (cold-pressed) oils**: coconut oil, gingelly (sesame) oil and more. It includes a customer storefront, a branded landing page and a full admin panel.

**Stack:** React 18 (Vite 5 + Tailwind 3 + Framer Motion) · PHP 8 API (no Composer) · MySQL / MariaDB · JWT + Email OTP + Google Sign-In · UPI/QR payment (admin-verified) · Cloudinary (optional)

---

## ✨ Features

### Storefront
- **Landing page** (`/`) with a hero banner carousel (managed in admin), brand intro, a wood-pressed vs refined comparison, categories, best sellers, new arrivals, brand story, Instagram gallery, an export section and a newsletter signup.
- **Shop**: search, category pages, filters built from live data (category, brand, price, on-sale), sorting and pagination.
- **Product page**:
  - image gallery with zoom, variants, stock status and specs
  - reviews with a rating breakdown
  - frequently-bought-together and related products
  - share buttons and a back-in-stock alert
- **Cart, Wishlist, Compare** and recently viewed products.
- **Checkout**:
  - saved addresses and coupon chips (including first-order-only coupons)
  - smart shipping: first order free, then free above a threshold set in admin
  - payment by **Cash on Delivery** or **UPI / QR**. UPI shows a QR with the exact amount; the customer submits the transaction ID and a screenshot, and an admin approves the payment.
- **Orders**:
  - status timeline and shipment tracking
  - reorder, cancel (stock is restocked automatically) and returns/refunds
  - printable invoice with a **delivery-verification QR** (`/verify-order/:id`)
- **Accounts**:
  - register with **email OTP**, or use **Google Sign-In**
  - forgot/reset password
  - 7-day sessions that refresh while you use the site
  - profile page with photo and addresses
- **Other**:
  - contact form (saved to the database and emailed)
  - About, Privacy and Terms pages
  - floating WhatsApp button and a mobile tab bar
- **PWA**: installable, with a service worker that caches the app shell (`public/sw.js`).

### Admin (`/admin`)
- **Dashboard**: KPI cards, revenue chart, order-status chart, top products, recent customers.
- **Products**:
  - create, edit and delete, with multiple images, variants and specifications
  - EAN-13 barcode, generated automatically if left blank
  - bulk CSV import and printable barcode labels
- **Categories, Banners, Coupons, Inventory** (low-stock and out-of-stock alerts).
- **Orders**: change status, set carrier and tracking number, "Save & notify" emails the customer. A **Payment Approvals** queue lists UPI orders waiting for verification.
- **Invoices**: every sale in one list, with view, print and delete.
- **Customers**: spend and order history; export to CSV / Excel / PDF.
- **Reviews** (hide / delete), **Returns** (approve / reject, restock automatically), **Messages** (contact inbox).
- **Reports**: date-range KPIs and charts, CSV export.
- **Settings**: changes go live on the storefront immediately, with no redeploy.
  - **Brand**: logo and store name.
  - **Contact** details.
  - **Announcement & shipping**: announcement bar, free-shipping threshold and fee.
  - **Social & WhatsApp** links.
  - **Homepage text** and **images**.
  - **Online payment**: UPI ID, payee name, QR image, bank details.
- Notification bell, plus live sync between the admin and the storefront.

---

## 📁 Project Structure

```
├── backend/                  # PHP API (front controller, no Composer)
│   ├── index.php             # Router + CORS
│   ├── routes.php            # All routes
│   ├── bootstrap.php         # Loads env, core classes, autoloader
│   ├── run_migration.php     # CLI migration runner
│   ├── .env.example          # Copy to .env (see Configuration)
│   ├── config/               # env loader (local/production sections), PDO
│   ├── core/                 # Response, Request, Jwt, Auth, Mailer, Img, Cloudinary, Razorpay
│   ├── controllers/          # Storefront controllers + admin/
│   └── storage/              # img-cache, logs (git-ignored)
├── database/
│   ├── maheshorganics.sql    # Base schema + seed data
│   └── migration_*.sql       # Incremental updates (apply in order)
├── frontend/                 # React + Vite + Tailwind
│   ├── public/               # Static files: banners, product photos, sw.js, manifest
│   └── src/
│       ├── api/client.js     # Axios instance (JWT, image-link expansion)
│       ├── context/          # Auth, Cart, Wishlist, Store, Theme, Compare
│       ├── landing/          # Landing page sections
│       ├── components/       # Navbar, Footer, ProductCard, …
│       ├── pages/            # Shop, Product, Cart, Checkout, Orders, auth/, static/
│       └── admin/            # Admin panel pages
├── depoly/                   # Ready-to-upload production bundle (build + backend + database)
├── DEPLOYMENT.md
└── DOCUMENTATION.md
```

---

## 🚀 Local Setup (XAMPP on Windows)

> Requirements: XAMPP (Apache + MySQL, PHP 8.1+), Node.js 18+.

### 1. Database
Start **Apache** and **MySQL**. In phpMyAdmin, import `database/maheshorganics.sql`, then every `database/migration_*.sql` file in number order. Or use the command line:

```bash
mysql -u root -p < database/maheshorganics.sql
for f in database/migration_*.sql; do mysql -u root -p maheshorganics_db < "$f"; done
```

You can also run a single migration with PHP:

```powershell
& 'D:\xampp\php\php.exe' backend\run_migration.php 030
```

### 2. Backend
Put the project inside `htdocs`, then create the env file:

```bash
cp backend/.env.example backend/.env   # then fill in the values
```

Check that the API works by opening `http://localhost/<project-folder>/backend/`. It should return `{"success":true,...}`.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev        # http://localhost:5181 (strict port, so the login session survives restarts)
```

By default the frontend calls the API at `http://localhost/Zap_Traders(Ecom)/backend`. If your project folder has a different name, set the path in `frontend/.env`:

```
VITE_API_URL=http://localhost/<project-folder>/backend
VITE_GOOGLE_CLIENT_ID=...          # optional
```

---

## 🔑 Configuration

One `backend/.env` file serves **both local and production**. The loader (`backend/config/env.php`) picks the section automatically from the host:

```ini
# Shared keys (both environments)
JWT_TTL=604800
SMTP_HOST=smtp.gmail.com
SMTP_USER=...
SMTP_PASS=...            # Gmail 16-char App Password
GOOGLE_CLIENT_ID=...

[local]                  # localhost, 127.*, LAN IPs, *.test, *.local
APP_ENV=development
DB_HOST=127.0.0.1
DB_NAME=maheshorganics_db
DB_USER=root
DB_PASS=
JWT_SECRET=dev-secret

[production]             # any other host
APP_ENV=production
DB_HOST=localhost
DB_NAME=...
DB_USER=...
DB_PASS="..."
JWT_SECRET=<long random string>
```

| Variable | Purpose |
|---|---|
| `DB_*` | MySQL connection |
| `JWT_SECRET` | Signs login tokens. Use a long random value in production |
| `MAIL_DRIVER` | `smtp` sends real email; `log` writes to `backend/storage/mail.log` |
| `SMTP_*` | SMTP login. For Gmail, use an **App Password** |
| `CLOUDINARY_*` | Optional image CDN. Without it, images are stored in the database and served as cached WebP |
| `RAZORPAY_*` | Optional gateway. The default online payment is UPI/QR, which needs no keys |
| `GOOGLE_CLIENT_ID` | Optional Google Sign-In. Must match `VITE_GOOGLE_CLIENT_ID` |

> ⚠️ **Never commit `.env` or `depoly.zip`.** Both contain real passwords and are listed in `.gitignore`.

---

## 📦 Deployment (cPanel)

1. Build the frontend: `cd frontend && npm run build`
2. Refresh the `depoly/` folder:
   - copy `frontend/dist/*` into it (delete the old `depoly/assets` first)
   - sync `backend/`, leaving out `storage/`
   - sync `database/`
3. Zip `depoly/` and upload it to `public_html` in cPanel File Manager, then extract.
4. In phpMyAdmin, run any **new** `migration_*.sql` files on the production database.
5. Hard-refresh the site (**Ctrl+Shift+R**) so the new service worker takes over.

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for the full guide.

---

## 🗄️ Database

**Base tables:** `users`, `auth_tokens`, `categories`, `products`, `product_images`, `product_variants`, `addresses`, `wishlist`, `cart`, `coupons`, `orders`, `order_items`, `reviews`, `recently_viewed`, `newsletter`.

**Added by migrations:** `banners`, `stock_notifications`, `notification_states`, `returns`, `settings`, `contact_messages`, `bills`, `bill_items`, plus extra columns such as UPI payment proof, `products.barcode` and shipment tracking.

### Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ auth_tokens : "OTP / reset"
    users ||--o{ addresses : has
    users ||--o{ orders : places
    users ||--o{ cart : holds
    users ||--o{ wishlist : saves
    users ||--o{ reviews : writes
    users ||--o{ recently_viewed : views
    users ||--o{ returns : requests
    users ||--o{ notification_states : "admin reads"
    users ||--o{ loyalty_transactions : has
    users |o--o{ bills : "customer / cashier"

    categories |o--o{ categories : "parent_id"
    categories ||--o{ products : groups

    products ||--o{ product_images : has
    products ||--o{ product_variants : has
    products ||--o{ reviews : receives
    products ||--o{ cart : "added to"
    products ||--o{ wishlist : "saved in"
    products ||--o{ recently_viewed : "viewed in"
    products ||--o{ stock_notifications : "back-in-stock"
    products |o--o{ order_items : "sold as"
    products |o--o{ bill_items : "sold as"
    product_variants |o--o{ cart : "selected in"

    addresses |o--o{ orders : "ships to"
    orders ||--|{ order_items : contains
    orders ||--o{ returns : "may have"
    orders |o--o{ loyalty_transactions : "earn / redeem"
    coupons |o..o{ orders : "coupon_code"
    bills ||--|{ bill_items : contains

    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar phone
        varchar password_hash
        enum role "customer | admin | cashier"
        tinyint is_verified
        mediumtext avatar_url
        enum status "active | blocked"
    }
    auth_tokens {
        bigint id PK
        bigint user_id FK
        varchar token
        enum type "email_otp | password_reset"
        datetime expires_at
        tinyint used
    }
    addresses {
        bigint id PK
        bigint user_id FK
        varchar full_name
        varchar phone
        varchar line1
        varchar city
        varchar state
        varchar pincode
        tinyint is_default
    }
    categories {
        bigint id PK
        bigint parent_id FK
        varchar name
        varchar slug UK
        mediumtext image_url
        tinyint is_active
    }
    products {
        bigint id PK
        bigint category_id FK
        varchar name
        varchar slug UK
        varchar barcode "EAN-13"
        varchar brand
        json specifications
        decimal price
        decimal mrp
        int stock
        decimal rating_avg
        int sold_count
        tinyint is_featured
        tinyint is_active
    }
    product_images {
        bigint id PK
        bigint product_id FK
        mediumtext image_url
        varchar public_id "Cloudinary"
        tinyint is_primary
        int sort_order
    }
    product_variants {
        bigint id PK
        bigint product_id FK
        varchar size
        varchar sku
        decimal price_diff
        int stock
    }
    cart {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
        bigint variant_id FK
        int quantity
    }
    wishlist {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
    }
    recently_viewed {
        bigint id PK
        bigint user_id FK
        bigint product_id FK
        timestamp viewed_at
    }
    reviews {
        bigint id PK
        bigint product_id FK
        bigint user_id FK
        tinyint rating "1-5"
        varchar title
        text comment
        tinyint is_hidden
    }
    coupons {
        bigint id PK
        varchar code UK
        enum type "percentage | fixed"
        decimal value
        decimal min_order
        int usage_limit
        tinyint first_order_only
        datetime expires_at
    }
    orders {
        bigint id PK
        varchar order_number UK
        bigint user_id FK
        bigint address_id FK
        json shipping_address "snapshot"
        decimal subtotal
        decimal discount
        decimal shipping_fee
        decimal total
        varchar coupon_code
        enum payment_method "cod | upi | razorpay"
        enum payment_status "pending | paid | failed | refunded"
        varchar payment_txn_id
        enum payment_approval "none | pending | approved | rejected"
        enum status "pending ... delivered | cancelled | returned"
        varchar carrier
        varchar tracking_number
    }
    order_items {
        bigint id PK
        bigint order_id FK
        bigint product_id FK
        varchar product_name "snapshot"
        decimal price
        int quantity
        decimal line_total
    }
    returns {
        bigint id PK
        bigint order_id FK
        bigint user_id FK
        varchar reason
        enum status "requested | approved | rejected | refunded"
    }
    loyalty_transactions {
        bigint id PK
        bigint user_id FK
        bigint order_id FK
        int points
        enum type
    }
    bills {
        bigint id PK
        varchar bill_number UK
        bigint cashier_id FK
        bigint user_id FK
        decimal total
        enum payment_method "cash | card | upi | split"
        enum status "paid | void"
    }
    bill_items {
        bigint id PK
        bigint bill_id FK
        bigint product_id FK
        varchar product_name
        decimal price
        int quantity
    }
    stock_notifications {
        bigint id PK
        bigint product_id FK
        varchar email
        tinyint notified
    }
    notification_states {
        bigint id PK
        bigint admin_id FK
        varchar notif_key
        enum status "read | dismissed"
    }
```

**Standalone tables** (no foreign keys):
- `settings`: key/value pairs for store settings
- `banners`: homepage slides
- `contact_messages`
- `newsletter`

**Snapshots:** `order_items` and `bill_items` keep a copy of the product name and price, and `orders.shipping_address` keeps a copy of the address. Old invoices stay correct even if a product or address is later edited or deleted.

| Recent migrations | What they do |
|---|---|
| `migration_024.sql` | UPI / QR payment: proof and approval columns, payee settings |
| `migration_025.sql` | `products.barcode` (EAN-13) |
| `migration_026.sql` | Catalogue performance indexes |
| `migration_029.sql` | Rebrands old default settings to Mahesh Organics |
| `migration_030.sql` | `users.avatar_url` → `MEDIUMTEXT` (profile photos) |
| `migration_031_fix_product_images.sql` | Repairs broken product image rows (coconut & gingelly oil) |

---

## 🔌 API

Every response has the shape `{ success, message, data }`. Protected routes need the header `Authorization: Bearer <jwt>`. Full reference: **[backend/API.md](backend/API.md)**.

```
POST /api/auth/register | login | verify-otp | google | forgot-password
GET  /api/products?search=&sort=     GET  /api/products/{slug}
GET  /api/categories                 GET  /api/store-info | payment-info | shipping-info
POST /api/cart                       POST /api/coupons/apply
POST /api/orders/cod                 POST /api/orders/upi
GET  /api/orders                     GET  /api/orders/verify/{id}?t=   (public)

GET  /api/products/{id}/thumb        GET  /api/product-images/{id}     (cached WebP images)
GET  /api/banners/{id}/image         GET  /api/categories/{slug}/thumb

/api/admin/*   products · categories · banners · coupons · orders · invoices ·
               customers · reviews · returns · messages · settings · reports
```

Large images are never sent inline in JSON. The API returns short `@api/...` links, which `frontend/src/api/client.js` expands to the right API address.

---

## 🛠️ Tech Notes
- **Security:** bcrypt passwords, HS256 JWT, PDO prepared statements, input validation, CORS. Password reset does not reveal which emails are registered.
- **Hosting:** PUT/DELETE requests are sent as POST with `X-HTTP-Method-Override`, so cPanel's ModSecurity firewall doesn't block them.
- **Images:** data-URI images are resized, converted to WebP once and cached in `backend/storage/img-cache`.
- **UI libraries:** Recharts (charts), Framer Motion and Lenis (animation and smooth scroll), Lucide (icons).

---

## 📄 License
MIT
