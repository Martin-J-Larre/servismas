export const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "No estás autenticado.",
      });
    }

    console.log("Rol recibido:", req.user.accountType);
    console.log("Roles permitidos:", allowedRoles);

    if (!allowedRoles.includes(req.user.accountType)) {
      return res.status(403).json({
        message: "No tenés permisos para acceder a este recurso.",
      });
    }

    next();
  };
};
