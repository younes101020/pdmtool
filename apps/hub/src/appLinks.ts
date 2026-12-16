export function getMassMealUrl(configuredUrl: string | undefined) {
  return configuredUrl?.trim() || 'http://127.0.0.1:5173/'
}
