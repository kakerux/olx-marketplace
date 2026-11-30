const express = require('express')
const RegisterRouter = express.Router()
const { signup, login } = require('./auth.controller')

RegisterRouter.post('/signup', signup)
RegisterRouter.post('/login', login)    

module.exports = RegisterRouter