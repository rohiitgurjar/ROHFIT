export function getServerConfig() {
    const production = process.env.NODE_ENV === "production";
    const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    let clientOrigin: URL;
    try { clientOrigin = new URL(origin); }
    catch { throw new Error("CLIENT_ORIGIN must be a valid origin URL"); }
    if (!["http:", "https:"].includes(clientOrigin.protocol) || clientOrigin.origin !== origin.replace(/\/$/, "")) {
        throw new Error("CLIENT_ORIGIN must contain only the origin (no path, query or credentials)");
    }

    const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? "0");
    if (!Number.isInteger(trustProxyHops) || trustProxyHops < 0 || trustProxyHops > 10) {
        throw new Error("TRUST_PROXY_HOPS must be an integer from 0 to 10");
    }
    if (production) {
        if (!process.env.CLIENT_ORIGIN || clientOrigin.protocol !== "https:") {
            throw new Error("Production requires an HTTPS CLIENT_ORIGIN");
        }
        if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32) {
            throw new Error("Production requires a strong JWT_SECRET of at least 32 bytes");
        }
        if (!(process.env.DATABASE_URL || (process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER))) {
            throw new Error("Production requires PostgreSQL connection settings");
        }
    }
    return { production, clientOrigin: clientOrigin.origin, trustProxyHops };
}
