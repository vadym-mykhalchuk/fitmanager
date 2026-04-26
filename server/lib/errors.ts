import type { NextFunction, Request, Response } from 'express';

export class RequestError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
  }
}

export const sendError = (res: Response, status: number, message: string): void => {
  res.status(status).json({ error: message });
};

export const handleServerError = (error: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  if (error instanceof RequestError) {
    sendError(res, error.status, error.message);
    return;
  }

  console.error(error);
  sendError(res, 500, 'Внутрішня помилка сервера.');
};
