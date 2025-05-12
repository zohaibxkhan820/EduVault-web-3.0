const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authcontroller');

router.post('/signup', register);
router.post('/signin', login);

module.exports = router;
