// All routes stay offline, including alternate hostnames and asset URLs.
// See README.md for the launch configuration.
export default {
  fetch() {
    return new Response("Temporarily unavailable. Please try again later.", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": "86400",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
  }
};
