function success(res, statusCode, data) {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}

function created(res, data) {
  return success(res, 201, data);
}

function message(res, statusCode, messageText) {
  return res.status(statusCode).json({
    success: true,
    message: messageText,
  });
}

function error(res, statusCode, messageText, details = undefined) {
  const body = {
    success: false,
    error: messageText,
  };
  if (details !== undefined) {
    body.details = details;
  }
  return res.status(statusCode).json(body);
}

module.exports = {
  success,
  created,
  message,
  error,
};
