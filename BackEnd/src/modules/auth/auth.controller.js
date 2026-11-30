const model = require('./auth.model')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')

const signup = async (req, res) => {
  try {
    const { name, email, password} = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const user = new model({ name, email, password: hashedPassword});
    await user.save();
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await model.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    let isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (['banned'].includes(user.accountStatus)) {
  return res.status(403).json({
    message: 'This account has been banned.'
       });
}
    const token = jwt.sign({ userId: user._id , role: user.role }, 'process.env.JWT_SECRET', { expiresIn: '1h' });
    res.status(200).json({ 
        message: 'Login successful',
        token , 
        role: user.role,
        name: user.name
     });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { signup, login };