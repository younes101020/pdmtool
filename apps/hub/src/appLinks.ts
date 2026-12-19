export function getMassMealUrl(configuredUrl: string | undefined) {
  return configuredUrl?.trim() || 'http://127.0.0.1:5173/'
}

export function getPhysiqUrl(configuredUrl: string | undefined) {
  return configuredUrl?.trim() || 'http://127.0.0.1:5175/'
}
