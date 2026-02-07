const jwt = require('jsonwebtoken');

// SSO Login (OAuth2/SAML)
exports.ssoLogin = async (req, res) => {
  const { token } = req.body;
  try {
    // Validate SSO token
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ token: jwt.sign({ user: payload }, process.env.JWT_SECRET, { expiresIn: '7d' }) });
  } catch (err) {
    res.status(401).json({ error: 'Invalid SSO token' });
  }
};
