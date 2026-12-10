import multer from "multer";
import { AppError } from "./errorHandler.js";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError(400, "Only JPEG and PNG image uploads are supported.", { received_mimetype: file.mimetype }));
    }
    cb(null, true);
  }
});

/**
 * Middleware expecting a single multipart file under field name `image`.
 * Converts multer validation errors into consistent 400 JSON responses.
 */
export function uploadPlantImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      if (err instanceof multer.MulterError) {
        return next(new AppError(400, `Upload error: ${err.message}`, { code: err.code }));
      }
      return next(err);
    }

    if (!req.file) {
      return next(new AppError(400, 'Missing image file. Send multipart/form-data with field "image" (JPEG or PNG).'));
    }

    next();
  });
}
