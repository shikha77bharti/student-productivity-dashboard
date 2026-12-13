const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  title: { type: String, default: '' },
  phone: { type: String, default: '' },
  bio: { type: String, default: '' }
});

module.exports = mongoose.model('User', UserSchema);
