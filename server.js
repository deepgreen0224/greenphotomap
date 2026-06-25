const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

const DB_FILE = 'data.json';
function readDB() {
  if (!fs.existsSync(DB_FILE)) return [];
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}
function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

app.post('/api/photos', upload.single('photo'), (req, res) => {
  const { lat, lng, comment } = req.body;
  if (!req.file || !lat || !lng) return res.status(400).json({ error: '사진과 위치 정보가 필요합니다' });

  const photos = readDB();
  const newPhoto = {
    id: Date.now(),
    filename: req.file.filename,
    lat: parseFloat(lat),
    lng: parseFloat(lng),
    comment: comment || '',
    created_at: new Date().toISOString()
  };
  photos.push(newPhoto);
  writeDB(photos);
  res.json(newPhoto);
});

app.get('/api/photos', (req, res) => {
  const photos = readDB().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json(photos);
});

app.delete('/api/photos/:id', (req, res) => {
  const photos = readDB();
  const id = parseInt(req.params.id);
  const photo = photos.find(p => p.id === id);
  if (!photo) return res.status(404).json({ error: '사진을 찾을 수 없습니다' });

  writeDB(photos.filter(p => p.id !== id));
  const filepath = path.join('uploads', photo.filename);
  if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
  res.json({ success: true });
});

app.listen(PORT, () => console.log(`PhotoMap server running on port ${PORT}`));
