const { globalError, ClientError } = require("shokhijakhon-error-handler");
const { parseAccessToken } = require("../lib/jwt.service");

module.exports = (req, res, next) => {
    try {
        let auth = req.headers.authorization;

        if (!auth) {
            throw new ClientError("No authorization header", 401);
        }

        const [tokenType, accessToken] = auth.split(" ");

        if (!tokenType || tokenType !== "Bearer" || !accessToken) {
            throw new ClientError("Invalid token format. Use Bearer <token>", 403);
        }

        let parseToken = parseAccessToken(accessToken);  

        req.user = parseToken;  

        return next();
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                code: "TOKEN_EXPIRED",
                message: "Access token expired"
            });
        }

        return globalError(error, res);
    }
};