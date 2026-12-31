CREATE TABLE IF NOT EXISTS empresas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS trabajadores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  credencial CHAR(5) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  empresa_id INT NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (empresa_id) REFERENCES empresas(id)
);
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(160) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  clave_hash VARCHAR(255) NOT NULL,
  rol ENUM('operador','supervisor') NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS registros (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  trabajador_id INT NOT NULL,
  fecha DATE NOT NULL,
  servicio ENUM('desayuno','almuerzo','cena') NOT NULL,
  fuera_de_horario BOOLEAN NOT NULL DEFAULT FALSE,
  registrado_en DATETIME NOT NULL,
  usuario_id INT NULL,
  -- La regla de negocio vive en la base: dos terminales a la vez no pueden duplicar una comida.
  UNIQUE KEY uq_una_comida (trabajador_id, fecha, servicio),
  KEY ix_fecha (fecha, servicio),
  FOREIGN KEY (trabajador_id) REFERENCES trabajadores(id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);
CREATE TABLE IF NOT EXISTS intentos_login (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  clave CHAR(64) NOT NULL,
  creado_en DATETIME NOT NULL,
  KEY ix_clave (clave, creado_en)
);
