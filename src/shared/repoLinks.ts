export const REPO_URL = 'https://github.com/OzSho/Mikumit'

export const RELEASES_LATEST_URL = 'https://github.com/OzSho/Mikumit/releases/latest'

export function repoBlobUrl(path: string): string {
  return `${REPO_URL}/blob/main/${path}`
}
