require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });const express = require('express')


const app = express()


const http = require('http')
const {initSocket}  = require('./utils/socket')


const RegisterRouter = require('./modules/auth/auth.routes')
const cors = require('cors')
app.use(cors())
app.use(express.json())

app.use(RegisterRouter)
app.use('/categories', require('./modules/categories/category.routes'));

  const { UPLOAD_DIR } = require('./middleware/upload');
  app.use('/uploads', express.static(UPLOAD_DIR));             
  app.use('/ads', require('./modules/ads/ads.routes'));


const ProfileRoutes = require('./modules/profile/profile.routes')
app.use('/profile' , ProfileRoutes)

require('./config/server')

app.use('/chat' , require('./modules/chat/chat.routes'))

app.use('/wishlist', require('./modules/wishlist/wishlist.routes'));

app.use('/admin' , require('./modules/admin/admin.routes'))

app.use('/subscription' , require('./modules/subscription/subscription.routes'))

const server = http.createServer(app)
initSocket(server)

server.listen(process.env.PORT , () => console.log('Server is running on port 3000'))


// app.listen(3000, () => {
//   console.log('Server is running on port 3000')
// }  )