// Netlify Blobs credentials are kept in Netlify environment variables.
// Never put the access token in frontend code or commit it to Git.
async function getMemoryPhotoStore() {
    const { getStore } = await import('@netlify/blobs');
    return getStore('vana-memory-photos');
}

module.exports = getMemoryPhotoStore;