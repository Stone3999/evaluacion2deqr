require('./tracing');
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

const db = new sqlite3.Database(':memory:');

db.serialize(() => {
  db.run("CREATE TABLE usuarios (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT, email TEXT)");
  db.run("INSERT INTO usuarios (nombre, email) VALUES ('Juan Perez', 'juan@example.com')");
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// READ ALL
app.get('/api/usuarios', (req, res) => {
  db.all("SELECT * FROM usuarios", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// CREATE
app.post('/api/usuarios', (req, res) => {
  const { nombre, email } = req.body;
  if (!nombre || !email) return res.status(400).json({ error: 'Campos requeridos' });

  db.run("INSERT INTO usuarios (nombre, email) VALUES (?, ?)", [nombre, email], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: this.lastID, nombre, email });
  });
});

// UPDATE
app.put('/api/usuarios/:id', (req, res) => {
  const { nombre, email } = req.body;
  db.run("UPDATE usuarios SET nombre = ?, email = ? WHERE id = ?", [nombre, email, req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ id: req.params.id, nombre, email });
  });
});

// DELETE
app.delete('/api/usuarios/:id', (req, res) => {
  db.run("DELETE FROM usuarios WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ message: 'Usuario eliminado' });
  });
});

app.listen(port, () => {
  console.log(`Servidor CRUD escuchando en puerto ${port}`);
});