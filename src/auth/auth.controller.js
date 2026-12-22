// src/auth/auth.controller.js
const AuthService = require('./auth.service');

const badRequest = (email, password) => !email || !password || typeof email !== 'string' || typeof password !== 'string';

exports.register = async (req, res) => {
  const { email, password } = req.body || {};
  if (badRequest(email, password)) return res.status(400).send('email and password are required');
  try {
    res.status(201).json(await AuthService.register(email, password));
  } catch (err) {
    const taken = /already in use/.test(err.message);
    res.status(taken ? 409 : 500).send(taken ? 'Email already in use' : 'Registration failed');
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (badRequest(email, password)) return res.status(400).send('email and password are required');
  try {
    // Passwords are stored as bcrypt hashes (see AuthService.register).
    res.json(await AuthService.login(email, password));
  } catch {
    res.status(401).send('Invalid credentials');
  }
};
