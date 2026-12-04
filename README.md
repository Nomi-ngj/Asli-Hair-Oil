# ASLI Naturals
Website and admin panel. Next.js, SQLite, Tailwind.

    npm install
    npm run dev

- Website: http://127.0.0.1:3000
- Admin: http://127.0.0.1:3000/admin (the first visit asks you to create the admin account)

`assets/defaults` holds the default pictures. `data` holds the database and uploads: back it up, it is not in git.
In production set `SETUP_CODE`, use HTTPS, and keep `data` on a disk that is not wiped (or set `DATA_DIR`). Run one server process.
No online payment is set up.
