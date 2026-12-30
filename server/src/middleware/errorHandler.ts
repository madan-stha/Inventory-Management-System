import { ErrorRequestHandler, RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { HttpError } from "../lib/httpError";

export const notFound: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

type ErrorBody = { message: string; details?: unknown };

const toHttp = (err: unknown): { status: number; body: ErrorBody } => {
  if (err instanceof HttpError) {
    return {
      status: err.status,
      body: { message: err.message, details: err.details },
    };
  }

  // Malformed JSON body, raised by express.json()
  if (
    typeof err === "object" &&
    err !== null &&
    (err as { type?: string }).type === "entity.parse.failed"
  ) {
    return { status: 400, body: { message: "Malformed JSON in request body" } };
  }

  // Also raised by express.json()
  if ((err as { type?: string } | null)?.type === "entity.too.large") {
    return { status: 413, body: { message: "The request is too large" } };
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002": {
        // Unique constraint, e.g. a product SKU: report it against the field
        // so forms can show it next to the input.
        const fields = Array.isArray(err.meta?.target)
          ? (err.meta.target as string[])
          : [];
        const label = (field: string) =>
          field === "sku" ? "This SKU" : `This ${field}`;
        return {
          status: 409,
          body: {
            message:
              fields.length === 1
                ? `${label(fields[0])} is already in use`
                : "A record with this value already exists",
            details: {
              fields,
              fieldErrors: Object.fromEntries(
                fields.map((field) => [
                  field,
                  [`${label(field)} is already in use`],
                ])
              ),
            },
          },
        };
      }
      case "P2025":
        return { status: 404, body: { message: "Record not found" } };
      case "P2020":
        return { status: 400, body: { message: "A value is out of range" } };
      case "P2003":
        return {
          status: 400,
          body: { message: "Related record does not exist" },
        };
    }
  }

  // Wrong or missing field types reaching Prisma. Replaced by Zod validation later.
  if (err instanceof Prisma.PrismaClientValidationError) {
    return { status: 400, body: { message: "Invalid request data" } };
  }

  return { status: 500, body: { message: "Internal server error" } };
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const { status, body } = toHttp(err);
  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }
  res.status(status).json(body);
};
