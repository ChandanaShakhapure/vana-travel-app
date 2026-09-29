// Netlify Blobs credentials are kept in Netlify environment variables.
// Never put the access token in frontend code or commit it to Git.
async function getMemoryPhotoStore() {
    const siteID = process.env.NETLIFY_SITE_ID || process.env.SITE_ID;
    const token = process.env.NETLIFY_AUTH_TOKEN;

    if (!siteID || !token) {
        throw new Error(
            'Netlify Blobs is not configured. Set NETLIFY_SITE_ID and NETLIFY_AUTH_TOKEN in Netlify.'
        );
    }

    const { getStore } = await import('@netlify/blobs');
    return getStore('vana-memory-photos', { siteID, token });
}

module.exports = getMemoryPhotoStore;