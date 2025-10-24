
export class SuccessResponse {

  constructor(message, data = {}, statusCode = 200) {
    this.success = true;
    this.message = message;
    this.data = data;
    this.statusCode = statusCode;
  }


  send(res) {
    return res.status(this.statusCode).json({
      success: this.success,
      message: this.message,
      data: this.data,
    });
  }
}


export class ErrorResponse {

  constructor(message, statusCode = 500, errors = {}) {
    this.success = false;
    this.message = message;
    this.errors = errors;
    this.statusCode = statusCode;
  }


  send(res) {
    return res.status(this.statusCode).json({
      success: this.success,
      message: this.message,
      errors: this.errors,
    });
  }
}
