const API_BASE = (function() {
  if (window.location.protocol === 'file:') {
    return 'http://localhost:3001/api';
  }
  return '/api';
})();

// Helper to make fetch requests with standard options (auth tokens, content-type headers)
async function request(endpoint, options = {}) {
  const token = localStorage.getItem('auth_token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Something went wrong with the request.');
    }

    return data;
  } catch (error) {
    console.error(`API request error on ${endpoint}:`, error);
    throw error;
  }
}

// API Service exports
const API = {
  auth: {
    async register(username, email, password) {
      return request('/auth/register', {
        method: 'POST',
        body: { username, email, password }
      });
    },

    async login(email, password) {
      return request('/auth/login', {
        method: 'POST',
        body: { email, password }
      });
    },

    async me() {
      return request('/auth/me', {
        method: 'GET'
      });
    }
  },

  posts: {
    async getAll(search = '', tag = '') {
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (tag) queryParams.append('tag', tag);
      
      const queryString = queryParams.toString();
      const endpoint = `/posts${queryString ? `?${queryString}` : ''}`;
      return request(endpoint, { method: 'GET' });
    },

    async get(id) {
      return request(`/posts/${id}`, { method: 'GET' });
    },

    async create(postData) {
      // postData is an object: { title, summary, content, cover_image, tags }
      return request('/posts', {
        method: 'POST',
        body: postData
      });
    },

    async update(id, postData) {
      return request(`/posts/${id}`, {
        method: 'PUT',
        body: postData
      });
    },

    async delete(id) {
      return request(`/posts/${id}`, {
        method: 'DELETE'
      });
    }
  },

  comments: {
    async getByPost(postId) {
      return request(`/posts/${postId}/comments`, { method: 'GET' });
    },

    async create(postId, content) {
      return request(`/posts/${postId}/comments`, {
        method: 'POST',
        body: { content }
      });
    },

    async delete(commentId) {
      return request(`/comments/${commentId}`, {
        method: 'DELETE'
      });
    }
  }
};
