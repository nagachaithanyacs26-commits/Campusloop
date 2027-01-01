export const getAuth = (req) => req.auth?.() || { userId: null }
