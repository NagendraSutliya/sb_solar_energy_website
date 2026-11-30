import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

// Ensure news_updates table exists
const ensureTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS news_updates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        brief TEXT NOT NULL,
        image_url MEDIUMTEXT DEFAULT NULL,
        category VARCHAR(100) DEFAULT 'Solar News',
        link VARCHAR(255) DEFAULT '',
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.warn('Note on news_updates table check:', err.message);
  }
};
ensureTable();

// GET /api/news - Fetch all news / blog posts
router.get('/', async (req, res) => {
  try {
    const { all } = req.query;
    let query = 'SELECT * FROM news_updates';
    const params = [];

    if (all !== '1' && all !== 'true') {
      query += ' WHERE is_active = 1';
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await pool.query(query, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('Error in GET /api/news:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/news/:id - Fetch single post
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM news_updates WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'News item not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error in GET /api/news/:id:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/news - Create new post
router.post('/', async (req, res) => {
  try {
    const { title, brief, image_url, category, link, is_active } = req.body;
    if (!title || !brief) {
      return res.status(400).json({ success: false, message: 'Title and brief are required' });
    }

    const [result] = await pool.query(
      'INSERT INTO news_updates (title, brief, image_url, category, link, is_active) VALUES (?, ?, ?, ?, ?, ?)',
      [
        title.trim(),
        brief.trim(),
        image_url || null,
        category || 'Solar News',
        link || '',
        is_active !== undefined ? (is_active ? 1 : 0) : 1,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM news_updates WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: rows[0], message: 'News update published' });
  } catch (error) {
    console.error('Error in POST /api/news:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/news/:id - Update existing post
router.put('/:id', async (req, res) => {
  try {
    const { title, brief, image_url, category, link, is_active } = req.body;
    const updates = [];
    const params = [];

    if (title !== undefined) { updates.push('title = ?'); params.push(title.trim()); }
    if (brief !== undefined) { updates.push('brief = ?'); params.push(brief.trim()); }
    if (image_url !== undefined) { updates.push('image_url = ?'); params.push(image_url); }
    if (category !== undefined) { updates.push('category = ?'); params.push(category); }
    if (link !== undefined) { updates.push('link = ?'); params.push(link); }
    if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active ? 1 : 0); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields provided for update' });
    }

    params.push(req.params.id);
    await pool.query(`UPDATE news_updates SET ${updates.join(', ')} WHERE id = ?`, params);

    const [rows] = await pool.query('SELECT * FROM news_updates WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: rows[0], message: 'News update saved' });
  } catch (error) {
    console.error('Error in PUT /api/news/:id:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/news/:id - Delete post
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM news_updates WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'News item deleted successfully' });
  } catch (error) {
    console.error('Error in DELETE /api/news/:id:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
