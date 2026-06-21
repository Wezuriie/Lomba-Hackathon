// 1. Panggil library express
const express = require('express');
const app = express();
const PORT = 3000;

// 2. Middleware agar API bisa membaca format JSON
app.use(express.json());

// 3. Logika API - Mengambil data (GET)
app.get('/api/halo', (req, res) => {
    res.json({
        pesan: "Halo! Ini adalah API pertama Anda.",
        status: "Sukses"
    });
});

// 4. Logika API - Mengirim data dari aplikasi (POST)
app.post('/api/pengguna', (req, res) => {
    const namaPengguna = req.body.nama;
    
    res.json({
        pesan: `Data pengguna ${namaPengguna} berhasil diterima!`,
        data: req.body
    });
});

// 5. Jalankan server
app.listen(PORT, () => {
    console.log(`Server API berjalan di http://localhost:${PORT}`);
});
