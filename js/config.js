/* Where to back up saves: the small service in cloud/, on Cloudflare's free plan. Only slugchemistry.com uses it, because the service turns other addresses away. Anywhere else, the game saves in the browser. */
window.SLUG_CLOUD = /^(www\.)?slugchemistry\.com$/.test(location.hostname) ? 'https://dr-slug-saves.kevinconroy.workers.dev/' : '';
