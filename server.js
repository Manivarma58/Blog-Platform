const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = 'blog_platform_jwt_secret_key_987654321!';

// Middleware to parse JSON and urlencoded data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, 'public')));

// --- AUTHENTICATION MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token missing. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token. Please log in again.' });
    }
    req.user = user;
    next();
  });
};

// --- AUTHENTICATION ROUTES ---

// 1. User Registration
app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields (username, email, password) are required.' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.run(
      `INSERT INTO users (username, email, password) VALUES (?, ?, ?)`,
      [username.trim(), email.toLowerCase().trim(), hashedPassword]
    );

    const token = jwt.sign({ id: result.id, username }, JWT_SECRET, { expiresIn: '24h' });
    res.status(201).json({
      message: 'User registered successfully!',
      token,
      user: { id: result.id, username, email }
    });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed: users.username')) {
      return res.status(409).json({ error: 'Username is already taken.' });
    }
    if (err.message.includes('UNIQUE constraint failed: users.email')) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Database error occurred during registration.' });
  }
});

// 2. User Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const user = await db.get(`SELECT * FROM users WHERE email = ?`, [email.toLowerCase().trim()]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    res.json({
      message: 'Login successful!',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Database error occurred during login.' });
  }
});

// 3. Get Current User Info
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await db.get(`SELECT id, username, email, created_at FROM users WHERE id = ?`, [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Fetch user error:', err);
    res.status(500).json({ error: 'Database error.' });
  }
});


// --- POSTS ROUTES ---

// 1. Get All Posts (with optional Search and Tag filtering)
app.get('/api/posts', async (req, res) => {
  const { search, tag } = req.query;
  let sql = `
    SELECT posts.*, users.username as author_name 
    FROM posts 
    JOIN users ON posts.user_id = users.id
  `;
  const params = [];
  const conditions = [];

  if (search) {
    conditions.push(`(posts.title LIKE ? OR posts.summary LIKE ? OR posts.content LIKE ? OR users.username LIKE ?)`);
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam, searchParam);
  }

  if (tag) {
    conditions.push(`posts.tags LIKE ?`);
    params.push(`%${tag}%`);
  }

  if (conditions.length > 0) {
    sql += ` WHERE ` + conditions.join(' AND ');
  }

  sql += ` ORDER BY posts.created_at DESC`;

  try {
    const posts = await db.all(sql, params);
    res.json(posts);
  } catch (err) {
    console.error('Fetch posts error:', err);
    res.status(500).json({ error: 'Failed to retrieve posts.' });
  }
});

// 2. Get Single Post
app.get('/api/posts/:id', async (req, res) => {
  const postId = req.params.id;
  try {
    const post = await db.get(
      `SELECT posts.*, users.username as author_name 
       FROM posts 
       JOIN users ON posts.user_id = users.id 
       WHERE posts.id = ?`,
      [postId]
    );

    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    res.json(post);
  } catch (err) {
    console.error('Fetch single post error:', err);
    res.status(500).json({ error: 'Failed to retrieve post details.' });
  }
});

// 3. Create a New Post (Auth Required)
app.post('/api/posts', authenticateToken, async (req, res) => {
  const { title, summary, content, cover_image, tags } = req.body;

  if (!title || !summary || !content) {
    return res.status(400).json({ error: 'Title, summary, and content are required.' });
  }

  try {
    const result = await db.run(
      `INSERT INTO posts (user_id, title, summary, content, cover_image, tags) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title.trim(),
        summary.trim(),
        content.trim(),
        cover_image ? cover_image.trim() : null,
        tags ? tags.trim() : null
      ]
    );

    res.status(201).json({
      message: 'Post created successfully!',
      postId: result.id
    });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Failed to create post.' });
  }
});

// 4. Update an Existing Post (Auth Required + Owner Only)
app.put('/api/posts/:id', authenticateToken, async (req, res) => {
  const postId = req.params.id;
  const { title, summary, content, cover_image, tags } = req.body;

  if (!title || !summary || !content) {
    return res.status(400).json({ error: 'Title, summary, and content are required.' });
  }

  try {
    // Check ownership
    const post = await db.get(`SELECT user_id FROM posts WHERE id = ?`, [postId]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized. You can only edit your own posts.' });
    }

    await db.run(
      `UPDATE posts 
       SET title = ?, summary = ?, content = ?, cover_image = ?, tags = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [
        title.trim(),
        summary.trim(),
        content.trim(),
        cover_image ? cover_image.trim() : null,
        tags ? tags.trim() : null,
        postId
      ]
    );

    res.json({ message: 'Post updated successfully!' });
  } catch (err) {
    console.error('Update post error:', err);
    res.status(500).json({ error: 'Failed to update post.' });
  }
});

// 5. Delete a Post (Auth Required + Owner Only)
app.delete('/api/posts/:id', authenticateToken, async (req, res) => {
  const postId = req.params.id;
  try {
    // Check ownership
    const post = await db.get(`SELECT user_id FROM posts WHERE id = ?`, [postId]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized. You can only delete your own posts.' });
    }

    await db.run(`DELETE FROM posts WHERE id = ?`, [postId]);
    res.json({ message: 'Post deleted successfully!' });
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({ error: 'Failed to delete post.' });
  }
});


// --- COMMENTS ROUTES ---

// 1. Get Comments for a Single Post
app.get('/api/posts/:id/comments', async (req, res) => {
  const postId = req.params.id;
  try {
    const comments = await db.all(
      `SELECT comments.*, users.username as author_name 
       FROM comments 
       JOIN users ON comments.user_id = users.id 
       WHERE comments.post_id = ? 
       ORDER BY comments.created_at ASC`,
      [postId]
    );
    res.json(comments);
  } catch (err) {
    console.error('Fetch comments error:', err);
    res.status(500).json({ error: 'Failed to retrieve comments.' });
  }
});

// 2. Add Comment to a Post (Auth Required)
app.post('/api/posts/:id/comments', authenticateToken, async (req, res) => {
  const postId = req.params.id;
  const { content } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Comment content cannot be empty.' });
  }

  try {
    // Verify post exists
    const post = await db.get(`SELECT id FROM posts WHERE id = ?`, [postId]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found. Cannot comment.' });
    }

    const result = await db.run(
      `INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)`,
      [postId, req.user.id, content.trim()]
    );

    const newComment = await db.get(
      `SELECT comments.*, users.username as author_name 
       FROM comments 
       JOIN users ON comments.user_id = users.id 
       WHERE comments.id = ?`,
      [result.id]
    );

    res.status(201).json({
      message: 'Comment added successfully!',
      comment: newComment
    });
  } catch (err) {
    console.error('Create comment error:', err);
    res.status(500).json({ error: 'Failed to submit comment.' });
  }
});

// 3. Delete a Comment (Auth Required + Owner Only)
app.delete('/api/comments/:id', authenticateToken, async (req, res) => {
  const commentId = req.params.id;
  try {
    const comment = await db.get(`SELECT user_id FROM comments WHERE id = ?`, [commentId]);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    if (comment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized. You can only delete your own comments.' });
    }

    await db.run(`DELETE FROM comments WHERE id = ?`, [commentId]);
    res.json({ message: 'Comment deleted successfully!' });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ error: 'Failed to delete comment.' });
  }
});


// Catch-all route to serve SPA on page refreshes / direct hits
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
