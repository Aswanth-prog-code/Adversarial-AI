export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Endpoint not found.' });
}

export function errorHandler(error, _req, res, _next) {
  const status = Number(error.statusCode || error.status) || 500;
  const message = status >= 500 ? 'The server could not complete this request.' : error.message;
  if (status >= 500) console.error(error.message);
  res.status(status).json({ error: message });
}
