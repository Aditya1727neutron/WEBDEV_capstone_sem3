export class ApiResponse {
  constructor(message, data = null) {
    this.success = true;
    this.message = message;
    this.data = data;
  }
}

export function sendSuccess(res, statusCode, message, data = null) {
  return res.status(statusCode).json(new ApiResponse(message, data));
}
