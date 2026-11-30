const mongoose = require('mongoose');

const newSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true
  } , 
    password: {
    type: String,
    required: true,
  }, 
  role: {
    type: String,
    default: 'user'
  }
});   

const model = mongoose.model('User', newSchema);

module.exports = model;