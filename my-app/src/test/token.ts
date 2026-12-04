const b64url = (obj: object) =>
    btoa(JSON.stringify(obj)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** Unsigned JWT with the given claims: enough for the frontend, which only decodes tokens. */
export const makeToken = (claims: Record<string, unknown>): string =>
    `${b64url({alg: "HS256", typ: "JWT"})}.${b64url(claims)}.signature`;

const inOneHour = () => Math.floor(Date.now() / 1000) + 3600;

export const adminToken = () =>
    makeToken({sub: "1,admin@gmail.com", email: "admin@gmail.com", roles: ["admin"], exp: inOneHour()});

export const userToken = () =>
    makeToken({sub: "2,user@gmail.com", email: "user@gmail.com", roles: ["user"], exp: inOneHour()});
