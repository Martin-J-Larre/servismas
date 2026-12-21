import multer from "multer";

const MAX_IMAGES = 6;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_FIELDS = 6;
const MAX_PARTS = MAX_IMAGES + MAX_FIELDS;

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

const storage = multer.memoryStorage();

const fileFilter = (req, file, callback) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return callback(
      new Error("Formato no permitido. Solo se aceptan JPG, PNG y WebP."),
    );
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_IMAGES,
    fields: MAX_FIELDS,
    parts: MAX_PARTS,
    fieldSize: 64 * 1024, // 64 KB por campo de texto
  },
});

export const uploadServiceImages = (req, res, next) => {
  upload.array("images", MAX_IMAGES)(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "Cada imagen puede pesar como máximo 5 MB.",
        });
      }

      if (
        error.code === "LIMIT_FILE_COUNT" ||
        error.code === "LIMIT_UNEXPECTED_FILE"
      ) {
        return res.status(400).json({
          message: "Podés subir un máximo de 6 imágenes por servicio.",
        });
      }

      if (error.code === "LIMIT_FIELD_COUNT") {
        return res.status(400).json({
          message: "El formulario contiene demasiados campos.",
        });
      }

      if (error.code === "LIMIT_PART_COUNT") {
        return res.status(400).json({
          message: "El formulario contiene demasiados elementos.",
        });
      }

      if (error.code === "LIMIT_FIELD_VALUE") {
        return res.status(400).json({
          message: "Uno de los campos del formulario es demasiado extenso.",
        });
      }

      return res.status(400).json({
        message: "Error al procesar las imágenes.",
      });
    }

    return res.status(400).json({
      message: error.message || "No se pudieron procesar las imágenes.",
    });
  });
};
