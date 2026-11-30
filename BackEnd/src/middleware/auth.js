const jwt = require('jsonwebtoken')

const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization // expected format: "Bearer <token>"
    console.log('Auth header :' , authHeader)

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'No token provided' })
    }

    const token = authHeader.split(' ')[1]

    try {
        // matches the literal secret used in Login's jwt.sign(...) call
        const decoded = jwt.verify(token, 'process.env.JWT_SECRET')
        req.user = decoded // shape: { UserId, Role } — capitalized, matching Login's payload
        next()
    } catch (error) {
        console.log('jwt error : ' , error.message)
        return res.status(401).json({ message: 'Invalid or expired token' })
    }
}

module.exports = authMiddleware 