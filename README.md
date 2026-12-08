# ASLI Naturals

**Asli Naturals: premium herbal hair oil store for Pakistan, built with Next.js and an admin panel for products, shipping, themes and English/Urdu translations.**

![Home page](docs/screenshots/home.jpg)

## The website

| Product page | Checkout with delivery by city |
| --- | --- |
| ![Product page](docs/screenshots/product.jpg) | ![Checkout](docs/screenshots/checkout.jpg) |
| **Ingredients** | **Hair care guides** |
| ![Ingredients](docs/screenshots/ingredients.jpg) | ![Guides](docs/screenshots/guides.jpg) |

### Urdu, right to left

![Home page in Urdu](docs/screenshots/home-urdu.jpg)

### On a phone

<p>
  <img src="docs/screenshots/mobile.jpg" alt="Home page on a phone" width="260">
  &nbsp;
  <img src="docs/screenshots/mobile-product.jpg" alt="Product page on a phone" width="260">
</p>

## The admin panel

Almost everything on the site can be changed here: texts, pictures, prices, shipping fees, colours, fonts, languages and search engine settings.

| Overview | Products |
| --- | --- |
| ![Admin overview](docs/screenshots/admin.jpg) | ![Product editor](docs/screenshots/admin-product.jpg) |
| **Colours and fonts** | **Translations** |
| ![Theme editor](docs/screenshots/admin-theme.jpg) | ![Translations](docs/screenshots/admin-translations.jpg) |
| **Search engines (SEO)** | |
| ![SEO settings](docs/screenshots/admin-seo.jpg) | |

## Features

- Shop, product, ingredients, about, contact, cart and checkout pages, plus hair care guides
- Cart and checkout with city and area for all of Pakistan, and shipping fees based on distance
- No online payment: orders are saved and confirmed by the shop
- Customer reviews managed in admin: screenshots, voice notes and videos (uploaded, or a YouTube, Instagram, TikTok or Facebook link), with stars, order, and show or hide
- English and Urdu (right to left). Add more languages in admin, or download and upload them as JSON. A language can be turned on only when it is 100% translated.
- Admin panel for page texts, products, prices, pictures, colours, fonts, shipping, orders and messages
- SEO: titles, descriptions and keywords for each page and language, share pictures, product price data, sitemap.xml, robots.txt and links between the language versions

## Run it

    npm install
    npm run dev

- Website: http://127.0.0.1:3000
- Admin: http://127.0.0.1:3000/admin (the first visit asks you to create the admin account)

Built with Next.js, React, SQLite (better-sqlite3), Tailwind CSS and sharp.

## Hosting

- The host must run Node.js and keep files on disk: the database and uploaded pictures are saved on the server. Serverless hosts such as Vercel need a different storage setup.
- `assets/defaults` holds the default pictures. `data` holds the database and uploads: back it up. It is not in git.
- In production set `SETUP_CODE` (a secret word asked for when the admin account is created), use HTTPS, and keep `data` on a disk that is not wiped (or set `DATA_DIR`). Run one server process.
- After going live, add the website address in Admin → Search engines (SEO).
