import "dotenv/config";

import app from "./app.js";
import connection from "./config/connection.js";

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connection();

    app.listen(PORT, () => {
      console.log(`ServisMás API ejecutándose en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo iniciar el servidor:", error.message);
    process.exit(1);
  }
};

startServer();
