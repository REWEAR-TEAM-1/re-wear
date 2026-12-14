const backendUrl = process.env.BACKEND_URL?.trim();

if (!backendUrl) {
  throw new Error("Set BACKEND_URL in the Vercel project environment.");
}

let backendOrigin;
try {
  const parsedUrl = new URL(backendUrl);
  if (
    parsedUrl.protocol !== "https:"
    || parsedUrl.pathname !== "/"
    || parsedUrl.search
    || parsedUrl.hash
    || parsedUrl.username
    || parsedUrl.password
  ) {
    throw new Error();
  }
  backendOrigin = parsedUrl.origin;
} catch {
  throw new Error("BACKEND_URL must be an HTTPS backend origin without credentials or a path.");
}

export const config = {
  rewrites: [
    {
      source: "/api/:path*",
      destination: `${backendOrigin}/api/:path*`,
    },
    {
      source: "/uploads/:path*",
      destination: `${backendOrigin}/uploads/:path*`,
    },
  ],
};
