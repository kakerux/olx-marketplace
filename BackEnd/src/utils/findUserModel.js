const mongoose = require('mongoose');
 
module.exports = function findUserModel() {
  const name = mongoose.modelNames().find((n) => /^users?$/i.test(n));
  return name ? mongoose.model(name) : null;
};