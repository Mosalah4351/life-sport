/**
 * Headers Middleware
 * Phase 1: Auth & Security Foundation
 * 
 * Custom headers for request/response handling,
 * language detection, and application metadata.
 */

const headersMiddleware = (req, res, next) => {
  // Add request ID for tracing
  res.setHeader('X-Request-ID', req.headers['x-request-id'] || generateRequestId());
  
  // Add API version header
  res.setHeader('X-API-Version', '1.0.0');
  
  // Cache control for API responses
  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
  
  // Pass to next middleware
  next();
};

/**
 * Generate a unique request ID
 * @returns {String} Unique request identifier
 */
function generateRequestId() {
  return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

module.exports = headersMiddleware;