// EAS reads the public origin from the preview environment at bundle time.
function checkPreview(value) {
  const failure = new Error("Set EXPO_PUBLIC_API_URL to the hosted staging HTTPS origin without a path or trailing slash.");
  let url;
  try { url = new URL(value); } catch { throw failure; }
  if (url.protocol !== "https:" || value !== url.origin || !url.hostname.includes(".") ||
      !/^[a-z0-9.-]+$/.test(url.hostname) || /^\d+(\.\d+){3}$/.test(url.hostname) ||
      /\.(internal|local|localhost|invalid|test|example)$/.test(url.hostname) ||
      /(^|\.)example\.(com|org|net)$/.test(url.hostname)) throw failure;
}

if (require.main === module && (process.env.EAS_BUILD_PROFILE === "preview" ||
    process.env.EXPO_PUBLIC_PUNDO_PREVIEW === "1" || process.argv.includes("--check"))) {
  checkPreview(process.env.EXPO_PUBLIC_API_URL);
}
module.exports = {checkPreview};
