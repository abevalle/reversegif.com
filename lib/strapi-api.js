/**
 * Strapi API client for blog functionality
 */

const STRAPI_API_URL = process.env.NEXT_PUBLIC_STRAPI_API_URL;
const STRAPI_API_TOKEN = process.env.NEXT_PUBLIC_STRAPI_API_TOKEN;

/**
 * Slugs are typed by hand in Strapi and can carry a stray leading or trailing
 * space, which would end up in the sitemap, links and canonical URLs.
 */
export function cleanSlug(slug) {
  return typeof slug === 'string' ? slug.trim() : slug;
}

// Handles both Strapi shapes: fields on the post, or under `attributes`
function withCleanSlug(post) {
  if (post?.attributes?.slug) {
    return { ...post, attributes: { ...post.attributes, slug: cleanSlug(post.attributes.slug) } };
  }
  if (post?.slug) {
    return { ...post, slug: cleanSlug(post.slug) };
  }
  return post;
}

/**
 * Fetch all blog posts with pagination
 * @param {number} page - Page number (starts at 1)
 * @param {number} pageSize - Number of items per page
 * @returns {Promise<Object>} - Blog posts data
 */
export async function fetchBlogPosts(page = 1, pageSize = 10) {
  try {
    
    const response = await fetch(
      `${STRAPI_API_URL}/api/reverse-gif-blog-posts?populate=SocialMediaMetaImage&pagination[page]=${page}&pagination[pageSize]=${pageSize}&sort=publishedAt:desc`,
      {
        headers: {
          'Authorization': `Bearer ${STRAPI_API_TOKEN}`
        }
      }
    );
    
    if (!response.ok) {
      throw new Error(`Error fetching blog posts: ${response.status}`);
    }
    
    const result = await response.json();
    
    if (Array.isArray(result?.data)) {
      result.data = result.data.map(withCleanSlug);
    }
    
    return result;
  } catch (error) {
    return { data: [], meta: { pagination: { total: 0 } } };
  }
}

/**
 * Fetch a single blog post by ID or slug
 * @param {string} idOrSlug - The post ID or slug
 * @returns {Promise<Object>} - Blog post data
 */
export async function fetchBlogPostBySlug(idOrSlug) {
  try {
    let url;
    
    // Check if idOrSlug is a number (ID) or string (slug)
    if (isNaN(idOrSlug)) {
      // It's a slug. Use $contains, then match exactly below, so a slug saved
      // with a stray space in Strapi is still found by its clean address.
      url = `${STRAPI_API_URL}/api/reverse-gif-blog-posts?populate=SocialMediaMetaImage&filters[slug][$contains]=${encodeURIComponent(cleanSlug(idOrSlug))}&pagination[pageSize]=100`;
    } else {
      // It's an ID
      url = `${STRAPI_API_URL}/api/reverse-gif-blog-posts/${idOrSlug}?populate=SocialMediaMetaImage`;
    }
    
    const response = await fetch(
      url,
      {
        headers: {
          'Authorization': `Bearer ${STRAPI_API_TOKEN}`
        }
      }
    );
    
    if (!response.ok) {
      throw new Error(`Error fetching blog post: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Handle different response formats based on whether we used ID or slug
    if (isNaN(idOrSlug)) {
      // For slug queries, we get an array of posts whose slug contains ours
      const posts = (data.data || []).map(withCleanSlug);
      return posts.find(p => (p.attributes?.slug || p.slug) === cleanSlug(idOrSlug)) || null;
    } else {
      // For ID queries, Strapi returns a different structure
      // The data is directly in data object, not in an array
      if (!data.data) {
        return null;
      }
      return data.data;
    }
  } catch (error) {
    return null;
  }
}

/**
 * Fetch featured blog posts
 * @param {number} limit - Number of featured posts to fetch
 * @returns {Promise<Array>} - Featured blog posts
 */
export async function fetchFeaturedBlogPosts(limit = 3) {
  try {
    
    const response = await fetch(
      `${STRAPI_API_URL}/api/reverse-gif-blog-posts?populate=SocialMediaMetaImage&pagination[pageSize]=${limit}&sort=publishedAt:desc`,
      {
        headers: {
          'Authorization': `Bearer ${STRAPI_API_TOKEN}`
        }
      }
    );
    
    if (!response.ok) {
      throw new Error(`Error fetching featured blog posts: ${response.status}`);
    }
    
    const data = await response.json();
    
    return (data.data || []).map(withCleanSlug);
  } catch (error) {
    return [];
  }
}

/**
 * Check if a post exists by ID
 * @param {string} id - The post ID
 * @returns {Promise<boolean>} - Whether the post exists
 */
export async function checkPostExists(id) {
  try {
    
    const response = await fetch(
      `${STRAPI_API_URL}/api/reverse-gif-blog-posts?filters[id][$eq]=${id}`,
      {
        headers: {
          'Authorization': `Bearer ${STRAPI_API_TOKEN}`
        }
      }
    );
    
    if (!response.ok) {
      return false;
    }
    
    const data = await response.json();
    return data.data && data.data.length > 0;
  } catch (error) {
    return false;
  }
} 