// Keep configuration independent of Cesium so it can be checked without WebGL.
export function mapboxTokenStatus(token) {
  const value = typeof token === 'string' ? token.trim() : '';
  if (!value) return 'missing';
  if (value.startsWith('sk.')) return 'secret';
  return value.startsWith('pk.') ? 'public' : 'invalid';
}
export function mapboxImageryConfig(token, compact = false) {
  const value = typeof token === 'string' ? token.trim() : '';
  if (mapboxTokenStatus(value) !== 'public') return null;
  return {
    url: `https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}${compact ? '' : '@2x'}.jpg90?access_token=${encodeURIComponent(value)}`,
    tileWidth: compact ? 256 : 512,
    tileHeight: compact ? 256 : 512,
    minimumLevel: 0,
    maximumLevel: 19,
    hasAlphaChannel: false,
    enablePickFeatures: false,
  };
}
