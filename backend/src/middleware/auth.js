function authMiddleware(req, res, next) {
    const configuredApiKey = process.env.API_KEY;

    // Authentication is optional. If API_KEY is not set, all requests are allowed.
    if (!configuredApiKey) {
        return next();
    }

    const providedApiKey = req.header("x-api-key");

    if (!providedApiKey || providedApiKey !== configuredApiKey) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    return next();
}

module.exports = authMiddleware;
