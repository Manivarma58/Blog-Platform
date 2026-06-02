// --- STATE MANAGEMENT ---
const state = {
  user: null,
  searchQuery: '',
  selectedTag: '',
  posts: []
};

// --- INITIALIZE APPLICATION ---
async function init() {
  // Check auth token on startup
  const token = localStorage.getItem('auth_token');
  if (token) {
    try {
      const response = await API.auth.me();
      state.user = response.user;
    } catch (err) {
      console.warn('Session expired or invalid token. Logging out...');
      localStorage.removeItem('auth_token');
      state.user = null;
    }
  }

  updateAuthUI();
  setupGlobalEvents();
  
  // Trigger initial route match
  handleRoute();
}

// --- SETUP GLOBAL EVENT LISTENERS ---
function setupGlobalEvents() {
  // Hash Routing
  window.addEventListener('hashchange', handleRoute);

  // Global Header Search
  const searchInput = document.getElementById('global-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      // If we are not on homepage or workspace, redirect to home to show results
      const hash = window.location.hash;
      if (hash !== '#/' && hash !== '' && hash !== '#/my-posts') {
        window.location.hash = '#/';
      } else {
        // Redraw current view (Home or workspace)
        renderCurrentView();
      }
    });
  }

  // Global Logout Button
  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('auth_token');
      state.user = null;
      updateAuthUI();
      showToast('Logged out successfully!', 'success');
      window.location.hash = '#/';
    });
  }
}

// --- UI UPDATE: AUTH STATE HEADER ---
function updateAuthUI() {
  const container = document.getElementById('auth-controls-container');
  const loginBtn = document.getElementById('btn-login-nav');
  const registerBtn = document.getElementById('btn-register-nav');
  const profileMenu = document.getElementById('user-profile-menu');
  const usernameDisplay = document.getElementById('username-display');
  const profileAvatar = document.getElementById('profile-avatar');

  const navCreate = document.getElementById('nav-create');
  const navMyPosts = document.getElementById('nav-myposts');

  if (state.user) {
    // Authenticated State
    if (loginBtn) loginBtn.style.display = 'none';
    if (registerBtn) registerBtn.style.display = 'none';
    if (profileMenu) profileMenu.style.display = 'flex';
    
    if (usernameDisplay) usernameDisplay.textContent = state.user.username;
    if (profileAvatar) profileAvatar.textContent = state.user.username.charAt(0);

    if (navCreate) navCreate.style.display = 'flex';
    if (navMyPosts) navMyPosts.style.display = 'flex';
  } else {
    // Guest State
    if (loginBtn) loginBtn.style.display = 'inline-flex';
    if (registerBtn) registerBtn.style.display = 'inline-flex';
    if (profileMenu) profileMenu.style.display = 'none';

    if (navCreate) navCreate.style.display = 'none';
    if (navMyPosts) navMyPosts.style.display = 'none';
  }
  
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

// --- CLIENT SIDE ROUTING ENGINE ---
function handleRoute() {
  const hash = window.location.hash || '#/';
  
  // Highlight active nav item
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => item.classList.remove('active'));

  if (hash === '#/' || hash === '') {
    document.getElementById('nav-home')?.classList.add('active');
  } else if (hash === '#/create') {
    document.getElementById('nav-create')?.classList.add('active');
  } else if (hash === '#/my-posts') {
    document.getElementById('nav-myposts')?.classList.add('active');
  }

  renderCurrentView();
}

// RENDER ACTIVE VIEW TARGET
async function renderCurrentView() {
  const mainContent = document.getElementById('app-main-content');
  const hash = window.location.hash || '#/';

  // 1. Home Feed Router
  if (hash === '#/' || hash === '') {
    renderHomeView(mainContent, false);
  }
  // 2. My Workspace Feed Router
  else if (hash === '#/my-posts') {
    if (!state.user) {
      window.location.hash = '#/login';
      return;
    }
    renderHomeView(mainContent, true);
  }
  // 3. Post Details View Router
  else if (hash.startsWith('#/post/')) {
    const postId = hash.split('#/post/')[1];
    renderPostDetailView(mainContent, postId);
  }
  // 4. Create Post Router
  else if (hash === '#/create') {
    if (!state.user) {
      window.location.hash = '#/login';
      return;
    }
    renderPostFormView(mainContent);
  }
  // 5. Edit Post Router
  else if (hash.startsWith('#/edit/')) {
    if (!state.user) {
      window.location.hash = '#/login';
      return;
    }
    const postId = hash.split('#/edit/')[1];
    renderPostFormView(mainContent, postId);
  }
  // 6. Login View Router
  else if (hash === '#/login') {
    renderLoginView(mainContent);
  }
  // 7. Register View Router
  else if (hash === '#/register') {
    renderRegisterView(mainContent);
  }
  // 8. 404 Route Fallback
  else {
    mainContent.innerHTML = `
      <div class="empty-state-container">
        <i data-lucide="alert-triangle"></i>
        <h2 class="empty-state-title">Page Not Found</h2>
        <p>The link you followed may be broken or the page has been moved.</p>
        <a href="#/" class="btn btn-primary btn-md" style="margin-top:20px;">Return Home</a>
      </div>
    `;
    lucide.createIcons();
  }
}

// --- VIEW RENDERING CONTROLLERS ---

// 1. HOME & WORKSPACE CATALOG VIEWS
async function renderHomeView(container, userWorkspaceOnly = false) {
  container.innerHTML = `
    <div class="loader-container">
      <div class="spinner"></div>
    </div>
  `;

  try {
    const posts = await API.posts.getAll(state.searchQuery, state.selectedTag);
    
    // Filter by author if user workspace tab is loaded
    const filteredPosts = userWorkspaceOnly 
      ? posts.filter(p => p.user_id === state.user?.id) 
      : posts;

    // Collect all unique tags for the tag cloud from posts
    const allTags = new Set();
    posts.forEach(post => {
      if (post.tags) {
        post.tags.split(',').forEach(tag => allTags.add(tag.trim()));
      }
    });

    let tagCloudHtml = `<button class="tag-btn ${!state.selectedTag ? 'active' : ''}" data-tag="">All</button>`;
    allTags.forEach(tag => {
      tagCloudHtml += `<button class="tag-btn ${state.selectedTag === tag ? 'active' : ''}" data-tag="${tag}">${tag}</button>`;
    });

    container.innerHTML = `
      <header class="feed-header">
        <h1 class="feed-title">${userWorkspaceOnly ? 'My Creative Space' : 'Discover Perspectives'}</h1>
        <p class="feed-subtitle">${userWorkspaceOnly ? 'Manage and update your published tech logs' : 'Explore articles, tutorials, and discussions on design, APIs, and dev ecosystems'}</p>
      </header>

      <section class="search-filter-section">
        <div class="mobile-search-bar">
          <i data-lucide="search"></i>
          <input type="text" id="mobile-search-input" value="${state.searchQuery}" placeholder="Search articles...">
        </div>
        <div class="tag-cloud">
          ${tagCloudHtml}
        </div>
      </section>

      ${filteredPosts.length === 0 ? `
        <div class="empty-state-container">
          <i data-lucide="folder-open"></i>
          <h3 class="empty-state-title">No articles match your selection</h3>
          <p>Try clearing your search query or choosing a different tag.</p>
          ${userWorkspaceOnly ? `<a href="#/create" class="btn btn-primary btn-md" style="margin-top: 20px;"><i data-lucide="pen-tool"></i> Write Your First Post</a>` : ''}
        </div>
      ` : `
        <div class="articles-grid">
          ${filteredPosts.map(post => {
            const dateStr = new Date(post.created_at).toLocaleDateString('en-US', {
              day: 'numeric', month: 'short', year: 'numeric'
            });
            const coverImg = post.cover_image || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=500&auto=format&fit=crop&q=60';
            const initials = post.author_name ? post.author_name.charAt(0) : 'U';
            
            // Format tag buttons
            const tagsHtml = post.tags 
              ? post.tags.split(',').map(t => `<span class="article-tag">${t.trim()}</span>`).join('')
              : '';

            return `
              <article class="glass-card article-card">
                <div class="article-img-wrapper">
                  <img class="article-img" src="${coverImg}" alt="${post.title}" loading="lazy">
                </div>
                <div class="article-card-body">
                  <div class="article-meta-tags">${tagsHtml}</div>
                  <h3 class="article-card-title">${escapeHTML(post.title)}</h3>
                  <p class="article-card-summary">${escapeHTML(post.summary)}</p>
                  
                  <div class="article-card-footer">
                    <div class="article-author-info">
                      <div class="article-author-avatar">${initials}</div>
                      <div class="article-author-details">
                        <span class="article-author-name">${escapeHTML(post.author_name || 'Anonymous')}</span>
                        <span class="article-date">${dateStr}</span>
                      </div>
                    </div>
                    <a href="#/post/${post.id}" class="article-read-link">Read <i data-lucide="arrow-right"></i></a>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;

    lucide.createIcons();

    // Bind tag click events
    container.querySelectorAll('.tag-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        state.selectedTag = e.target.getAttribute('data-tag');
        renderHomeView(container, userWorkspaceOnly);
      });
    });

    // Bind mobile search input events
    const mobSearch = container.querySelector('#mobile-search-input');
    if (mobSearch) {
      mobSearch.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        const globalSearch = document.getElementById('global-search');
        if (globalSearch) globalSearch.value = e.target.value;
        renderHomeView(container, userWorkspaceOnly);
      });
    }

  } catch (err) {
    showToast(err.message, 'error');
    container.innerHTML = `
      <div class="empty-state-container">
        <i data-lucide="alert-octagon"></i>
        <h3 class="empty-state-title">Failed to load articles</h3>
        <p>${err.message}</p>
        <button class="btn btn-primary btn-md" onclick="window.location.reload()" style="margin-top:20px;">Retry</button>
      </div>
    `;
    lucide.createIcons();
  }
}

// 2. ARTICLE DETAIL & COMMENTS ENGINE VIEW
async function renderPostDetailView(container, postId) {
  container.innerHTML = `
    <div class="loader-container">
      <div class="spinner"></div>
    </div>
  `;

  try {
    const [post, comments] = await Promise.all([
      API.posts.get(postId),
      API.comments.getByPost(postId)
    ]);

    const dateStr = new Date(post.created_at).toLocaleDateString('en-US', {
      day: 'numeric', month: 'long', year: 'numeric'
    });

    const isAuthor = state.user && state.user.id === post.user_id;
    const coverImg = post.cover_image || 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1000&auto=format&fit=crop&q=80';

    container.innerHTML = `
      <article class="detail-view">
        <a href="#/" class="detail-back-btn"><i data-lucide="chevron-left"></i> Back to feed</a>
        
        <img class="detail-cover" src="${coverImg}" alt="${post.title}">

        <div class="detail-meta">
          <div class="article-author-info">
            <div class="article-author-avatar" style="width:38px; height:38px; font-size:0.95rem;">
              ${post.author_name ? post.author_name.charAt(0) : 'U'}
            </div>
            <div class="article-author-details">
              <span class="article-author-name" style="font-size:0.95rem;">${escapeHTML(post.author_name || 'Anonymous')}</span>
              <span class="article-date" style="font-size:0.8rem;">Published on ${dateStr}</span>
            </div>
          </div>

          ${isAuthor ? `
            <div class="detail-actions-panel">
              <a href="#/edit/${post.id}" class="btn btn-secondary btn-sm"><i data-lucide="edit-3"></i> Edit</a>
              <button id="btn-delete-post" class="btn btn-danger btn-sm"><i data-lucide="trash-2"></i> Delete</button>
            </div>
          ` : ''}
        </div>

        <h1 class="detail-title">${escapeHTML(post.title)}</h1>
        
        <div class="detail-content">
          ${post.content} <!-- Injected as HTML to support rich text seeding -->
        </div>

        <!-- COMMENTS CONTAINER SECTION -->
        <section class="comments-section">
          <h3 class="comments-section-title">Discussions (<span id="comments-count">${comments.length}</span>)</h3>
          
          <div class="comment-editor-wrapper">
            ${state.user ? `
              <form id="comment-form">
                <textarea class="comment-input-glass" id="comment-textarea" placeholder="Add your feedback or join the discussion..." required></textarea>
                <button type="submit" class="btn btn-primary btn-sm"><i data-lucide="send"></i> Post Comment</button>
              </form>
            ` : `
              <div class="comment-auth-alert">
                Want to join the conversation? <a href="#/login">Log in</a> or <a href="#/register">sign up</a> to post comments.
              </div>
            `}
          </div>

          <div class="comments-list" id="comments-list-container">
            ${comments.length === 0 ? `
              <div class="empty-comments-state" style="text-align:center; padding:30px; color:var(--text-muted); font-size:0.9rem;">
                No comments yet. Start the conversation!
              </div>
            ` : comments.map(comment => renderCommentHTML(comment)).join('')}
          </div>
        </section>
      </article>
    `;

    lucide.createIcons();

    // Bind delete post event
    if (isAuthor) {
      container.querySelector('#btn-delete-post').addEventListener('click', async () => {
        if (confirm('Are you sure you want to delete this blog post? This cannot be undone.')) {
          try {
            await API.posts.delete(post.id);
            showToast('Post deleted successfully!', 'success');
            window.location.hash = '#/';
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    }

    // Bind add comment form submit event
    const commentForm = container.querySelector('#comment-form');
    if (commentForm) {
      commentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const textarea = container.querySelector('#comment-textarea');
        const content = textarea.value;
        if (!content.trim()) return;

        try {
          const response = await API.comments.create(post.id, content);
          showToast('Comment posted!', 'success');
          textarea.value = '';
          
          // Prepend new comment to DOM
          const commentsList = container.querySelector('#comments-list-container');
          const emptyNotice = commentsList.querySelector('.empty-comments-state');
          if (emptyNotice) emptyNotice.remove();
          
          const newCommentHtml = renderCommentHTML(response.comment);
          commentsList.insertAdjacentHTML('beforeend', newCommentHtml);
          
          // Update comment count
          const countBadge = container.querySelector('#comments-count');
          countBadge.textContent = parseInt(countBadge.textContent) + 1;
          
          lucide.createIcons();
          bindCommentDeleteEvents(container);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }

    // Bind comment delete events initially
    bindCommentDeleteEvents(container);

  } catch (err) {
    showToast(err.message, 'error');
    container.innerHTML = `
      <div class="empty-state-container">
        <i data-lucide="alert-octagon"></i>
        <h3 class="empty-state-title">Failed to load article details</h3>
        <p>${err.message}</p>
        <a href="#/" class="btn btn-primary btn-sm" style="margin-top:20px;">Back to feed</a>
      </div>
    `;
    lucide.createIcons();
  }
}

// HELPER: RENDER SINGLE COMMENT DYNAMIC HTML
function renderCommentHTML(comment) {
  const dateStr = new Date(comment.created_at).toLocaleDateString('en-US', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  });
  const initials = comment.author_name ? comment.author_name.charAt(0) : 'U';
  const isCommentOwner = state.user && state.user.id === comment.user_id;

  return `
    <div class="comment-item" id="comment-node-${comment.id}">
      <div class="comment-avatar">${initials}</div>
      <div class="comment-body">
        <div class="comment-header">
          <span class="comment-author-name">${escapeHTML(comment.author_name || 'Anonymous')}</span>
          <div style="display:flex; align-items:center; gap:12px;">
            <span class="comment-date">${dateStr}</span>
            ${isCommentOwner ? `
              <button class="comment-delete-btn" data-comment-id="${comment.id}" title="Delete comment">
                <i data-lucide="trash-2"></i>
              </button>
            ` : ''}
          </div>
        </div>
        <p class="comment-text">${escapeHTML(comment.content)}</p>
      </div>
    </div>
  `;
}

// BIND ACTIONS FOR COMMENT DELETE BUTTONS
function bindCommentDeleteEvents(container) {
  container.querySelectorAll('.comment-delete-btn').forEach(btn => {
    // Remove previous event listener to avoid duplicates
    const clone = btn.cloneNode(true);
    btn.parentNode.replaceChild(clone, btn);

    clone.addEventListener('click', async (e) => {
      const commentId = clone.getAttribute('data-comment-id');
      if (confirm('Delete this comment?')) {
        try {
          await API.comments.delete(commentId);
          showToast('Comment deleted.', 'success');
          
          // Remove comment node from DOM
          const commentNode = container.querySelector(`#comment-node-${commentId}`);
          if (commentNode) commentNode.remove();
          
          // Update badge
          const countBadge = container.querySelector('#comments-count');
          countBadge.textContent = Math.max(0, parseInt(countBadge.textContent) - 1);
          
          // If comments container is empty, insert empty notice
          const commentsList = container.querySelector('#comments-list-container');
          if (commentsList.children.length === 0) {
            commentsList.innerHTML = `
              <div class="empty-comments-state" style="text-align:center; padding:30px; color:var(--text-muted); font-size:0.9rem;">
                No comments yet. Start the conversation!
              </div>
            `;
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    });
  });
}

// 3. POST PUBLISH & EDITOR VIEWS
async function renderPostFormView(container, editPostId = null) {
  const isEdit = !!editPostId;
  container.innerHTML = `
    <div class="loader-container">
      <div class="spinner"></div>
    </div>
  `;

  let post = { title: '', summary: '', content: '', cover_image: '', tags: '' };

  if (isEdit) {
    try {
      post = await API.posts.get(editPostId);
      // Verify ownership
      if (post.user_id !== state.user?.id) {
        showToast('Unauthorized access. You do not own this post.', 'error');
        window.location.hash = '#/';
        return;
      }
    } catch (err) {
      showToast(err.message, 'error');
      window.location.hash = '#/';
      return;
    }
  }

  container.innerHTML = `
    <div class="glass-card form-view">
      <a href="#/" class="detail-back-btn"><i data-lucide="chevron-left"></i> Back to feed</a>
      <h1 class="form-title">${isEdit ? 'Refine Workspace' : 'Draft New Article'}</h1>
      <p class="form-subtitle">${isEdit ? 'Make adjustments to your published blog post.' : 'Share your coding journeys, design tokens, or setup guides.'}</p>
      
      <form id="post-form">
        <div class="form-group">
          <label for="post-title">Title</label>
          <input type="text" id="post-title" class="form-control" value="${escapeHTML(post.title)}" placeholder="e.g. Mastering CSS Grid and Flexbox" required>
        </div>

        <div class="form-group">
          <label for="post-summary">Short Summary</label>
          <input type="text" id="post-summary" class="form-control" value="${escapeHTML(post.summary)}" placeholder="A brief sentence describing this post for the feed page cards..." required>
        </div>

        <div class="form-group">
          <label for="post-cover">Cover Image URL (Optional)</label>
          <input type="url" id="post-cover" class="form-control" value="${escapeHTML(post.cover_image || '')}" placeholder="https://images.unsplash.com/photo-...">
        </div>

        <div class="form-group">
          <label for="post-tags">Tags (Comma-separated)</label>
          <input type="text" id="post-tags" class="form-control" value="${escapeHTML(post.tags || '')}" placeholder="e.g. CSS, Design, Frontend">
        </div>

        <div class="form-group">
          <label for="post-content">Content (HTML / Paragraphs)</label>
          <textarea id="post-content" class="form-control" placeholder="Write details here. Supports standard HTML paragraphs <p>, titles <h3>, list items <li>..." required>${post.content}</textarea>
        </div>

        <div class="form-actions">
          <a href="#/" class="btn btn-secondary btn-sm">Discard</a>
          <button type="submit" class="btn btn-primary btn-sm">
            <i data-lucide="check"></i> ${isEdit ? 'Update Log' : 'Publish Article'}
          </button>
        </div>
      </form>
    </div>
  `;

  lucide.createIcons();

  // Submit Handler
  container.querySelector('#post-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = container.querySelector('#post-title').value;
    const summary = container.querySelector('#post-summary').value;
    const cover_image = container.querySelector('#post-cover').value;
    const tags = container.querySelector('#post-tags').value;
    const content = container.querySelector('#post-content').value;

    const payload = { title, summary, cover_image, tags, content };

    try {
      if (isEdit) {
        await API.posts.update(editPostId, payload);
        showToast('Article updated successfully!', 'success');
        window.location.hash = `#/post/${editPostId}`;
      } else {
        const response = await API.posts.create(payload);
        showToast('Article published successfully!', 'success');
        window.location.hash = `#/post/${response.postId}`;
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// 4. AUTHENTICATION: LOGIN VIEW
function renderLoginView(container) {
  container.innerHTML = `
    <div class="glass-card auth-view">
      <h1 class="form-title" style="text-align:center; margin-bottom:12px;">Welcome Back</h1>
      <p class="form-subtitle" style="text-align:center;">Enter your details below to manage your posts and start commenting.</p>
      
      <form id="login-form">
        <div class="form-group">
          <label for="login-email">Email Address</label>
          <input type="email" id="login-email" class="form-control" placeholder="e.g. user@example.com" required>
        </div>
        <div class="form-group">
          <label for="login-password">Password</label>
          <input type="password" id="login-password" class="form-control" placeholder="••••••••" required>
        </div>

        <button type="submit" class="btn btn-primary btn-md" style="width:100%; margin-top:16px;">
          Sign In
        </button>
      </form>

      <p class="auth-redirect">Don't have an account yet? <a href="#/register">Join Now</a></p>
    </div>
  `;

  // Submit Handler
  container.querySelector('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = container.querySelector('#login-email').value;
    const password = container.querySelector('#login-password').value;

    try {
      const response = await API.auth.login(email, password);
      localStorage.setItem('auth_token', response.token);
      state.user = response.user;
      
      updateAuthUI();
      showToast(`Welcome back, ${state.user.username}!`, 'success');
      window.location.hash = '#/';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

// 5. AUTHENTICATION: REGISTER VIEW
function renderRegisterView(container) {
  container.innerHTML = `
    <div class="glass-card auth-view">
      <h1 class="form-title" style="text-align:center; margin-bottom:12px;">Create Account</h1>
      <p class="form-subtitle" style="text-align:center;">Sign up below to publish articles and comment on standard logs.</p>
      
      <form id="register-form">
        <div class="form-group">
          <label for="reg-username">Username</label>
          <input type="text" id="reg-username" class="form-control" placeholder="e.g. techcoder" required>
        </div>
        <div class="form-group">
          <label for="reg-email">Email Address</label>
          <input type="email" id="reg-email" class="form-control" placeholder="e.g. user@example.com" required>
        </div>
        <div class="form-group">
          <label for="reg-password">Password</label>
          <input type="password" id="reg-password" class="form-control" placeholder="At least 6 characters" minlength="6" required>
        </div>

        <button type="submit" class="btn btn-primary btn-md" style="width:100%; margin-top:16px;">
          Register Account
        </button>
      </form>

      <p class="auth-redirect">Already have an account? <a href="#/login">Sign In</a></p>
    </div>
  `;

  // Submit Handler
  container.querySelector('#register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = container.querySelector('#reg-username').value;
    const email = container.querySelector('#reg-email').value;
    const password = container.querySelector('#reg-password').value;

    try {
      const response = await API.auth.register(username, email, password);
      localStorage.setItem('auth_token', response.token);
      state.user = response.user;
      
      updateAuthUI();
      showToast(`Welcome aboard, ${state.user.username}!`, 'success');
      window.location.hash = '#/';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}


// --- TOAST NOTIFICATIONS HELPER ---
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = 'info';
  if (type === 'success') icon = 'check-circle';
  else if (type === 'error') icon = 'x-circle';
  else if (type === 'warning') icon = 'alert-triangle';

  toast.innerHTML = `
    <i data-lucide="${icon}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  lucide.createIcons();

  // Remove toast after animation ends
  setTimeout(() => {
    toast.style.animation = 'slide-in var(--transition-fast) reverse forwards';
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, 3500);
}


// --- UTILITY HOOKS ---
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Start app when DOM loads
document.addEventListener('DOMContentLoaded', init);
// Run init immediately if DOM is already parsed
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  init();
}
