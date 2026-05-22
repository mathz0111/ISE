-- MySQL Workbench Forward Engineering

SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- -----------------------------------------------------
-- Schema mydb
-- -----------------------------------------------------

-- -----------------------------------------------------
-- Schema mydb
-- -----------------------------------------------------
CREATE SCHEMA IF NOT EXISTS `mydb` DEFAULT CHARACTER SET utf8 ;
-- -----------------------------------------------------
-- Schema db_ise
-- -----------------------------------------------------

-- -----------------------------------------------------
-- Schema db_ise
-- -----------------------------------------------------
CREATE SCHEMA IF NOT EXISTS `db_ise` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci ;
USE `mydb` ;


USE `db_ise` ;

-- -----------------------------------------------------
-- Table `db_ise`.`usuarios`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`usuarios` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL,
  `senha` VARCHAR(255) NOT NULL,
  `telefone` VARCHAR(15) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `email` (`email` ASC) VISIBLE,
  UNIQUE INDEX `id_UNIQUE` (`id` ASC) VISIBLE,
  UNIQUE INDEX `telefone_UNIQUE` (`telefone` ASC) VISIBLE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`classes`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`classes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome_curso` VARCHAR(50) NOT NULL,
  `serie` VARCHAR(20) NOT NULL,
  `codigo_acesso` VARCHAR(20) NOT NULL,
  `id_coordenador` INT NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `codigo_acesso` (`codigo_acesso` ASC) VISIBLE,
  INDEX `id_coordenador` (`id_coordenador` ASC) VISIBLE,
  UNIQUE INDEX `id_UNIQUE` (`id` ASC) VISIBLE,
  CONSTRAINT `classes_ibfk_1`
    FOREIGN KEY (`id_coordenador`)
    REFERENCES `db_ise`.`usuarios` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`comunicados`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`comunicados` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `titulo` VARCHAR(100) NOT NULL,
  `descricao` TEXT NOT NULL,
  `assunto` VARCHAR(50) NOT NULL,
  `data_criacao` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status` ENUM('Ativo', 'Encerrado') NOT NULL,
  `id_classe` INT NOT NULL,
  `id_representante` INT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_classe` (`id_classe` ASC) VISIBLE,
  INDEX `id_representante` (`id_representante` ASC) VISIBLE,
  CONSTRAINT `comunicados_ibfk_1`
    FOREIGN KEY (`id_classe`)
    REFERENCES `db_ise`.`classes` (`id`),
  CONSTRAINT `comunicados_ibfk_2`
    FOREIGN KEY (`id_representante`)
    REFERENCES `db_ise`.`usuarios` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`comunicados_visualizacao`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`comunicados_visualizacao` (
  `id_comunicado` INT NOT NULL,
  `id_usuario` INT NOT NULL,
  `visto` ENUM('Visto', 'Nao Visto') NOT NULL,
  `data_visualizacao` TIMESTAMP NOT NULL,
  INDEX `id_comunicado` (`id_comunicado` ASC) VISIBLE,
  INDEX `id_usuario` (`id_usuario` ASC) VISIBLE,
  PRIMARY KEY (`id_comunicado`, `id_usuario`),
  CONSTRAINT `comunicados_visualizacao_ibfk_1`
    FOREIGN KEY (`id_comunicado`)
    REFERENCES `db_ise`.`comunicados` (`id`),
  CONSTRAINT `comunicados_visualizacao_ibfk_2`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `db_ise`.`usuarios` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`materias`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`materias` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(50) NOT NULL,
  `id_classe` INT NOT NULL,
  `professor` VARCHAR(100) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_classe` (`id_classe` ASC) VISIBLE,
  CONSTRAINT `materias_ibfk_1`
    FOREIGN KEY (`id_classe`)
    REFERENCES `db_ise`.`classes` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`conteudos`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`conteudos` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `titulo` VARCHAR(100) NOT NULL,
  `descricao` TEXT NOT NULL,
  `data_postagem` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `id_materia` INT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_materia` (`id_materia` ASC) VISIBLE,
  CONSTRAINT `conteudos_ibfk_1`
    FOREIGN KEY (`id_materia`)
    REFERENCES `db_ise`.`materias` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`enquetes`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`enquetes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `pergunta` TEXT NOT NULL,
  `data_fim` DATETIME NOT NULL,
  `status` ENUM('Aberta', 'Encerrada') NOT NULL,
  `id_classe` INT NOT NULL,
  `id_representante` INT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_classe` (`id_classe` ASC) VISIBLE,
  INDEX `id_representante` (`id_representante` ASC) VISIBLE,
  CONSTRAINT `enquetes_ibfk_1`
    FOREIGN KEY (`id_classe`)
    REFERENCES `db_ise`.`classes` (`id`),
  CONSTRAINT `enquetes_ibfk_2`
    FOREIGN KEY (`id_representante`)
    REFERENCES `db_ise`.`usuarios` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`feedbacks`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`feedbacks` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `mensagem` TEXT NOT NULL,
  `data_envio` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `id_usuario` INT NOT NULL,
  `id_classe` INT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_usuario` (`id_usuario` ASC) VISIBLE,
  INDEX `id_classe` (`id_classe` ASC) VISIBLE,
  UNIQUE INDEX `id_UNIQUE` (`id` ASC) VISIBLE,
  CONSTRAINT `feedbacks_ibfk_1`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `db_ise`.`usuarios` (`id`),
  CONSTRAINT `feedbacks_ibfk_2`
    FOREIGN KEY (`id_classe`)
    REFERENCES `db_ise`.`classes` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`listas`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`listas` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `titulo` VARCHAR(100) NOT NULL,
  `descricao` TEXT NOT NULL,
  `data_fim` DATETIME NULL DEFAULT NULL,
  `status` ENUM('Aberta', 'Encerrada') NOT NULL,
  `id_classe` INT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_classe` (`id_classe` ASC) VISIBLE,
  CONSTRAINT `listas_ibfk_1`
    FOREIGN KEY (`id_classe`)
    REFERENCES `db_ise`.`classes` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`notificacoes`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`notificacoes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `mensagem` TEXT NOT NULL,
  `data_envio` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `lida` ENUM('Lida', 'Nao Lida') NOT NULL,
  `id_usuario` INT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_usuario` (`id_usuario` ASC) VISIBLE,
  CONSTRAINT `notificacoes_ibfk_1`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `db_ise`.`usuarios` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`pagamentos`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`pagamentos` (
  `id_lista` INT NOT NULL,
  `id_usuario` INT NOT NULL,
  `status` ENUM('Pago', 'Metade', 'Pendente') NULL,
  PRIMARY KEY (`id_lista`, `id_usuario`),
  INDEX `id_usuario` (`id_usuario` ASC) VISIBLE,
  CONSTRAINT `pagamentos_ibfk_1`
    FOREIGN KEY (`id_lista`)
    REFERENCES `db_ise`.`listas` (`id`),
  CONSTRAINT `pagamentos_ibfk_2`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `db_ise`.`usuarios` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`pontuacoes`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`pontuacoes` (
  `id_usuario` INT NOT NULL,
  `pontos` INT NULL DEFAULT '0',
  PRIMARY KEY (`id_usuario`),
  UNIQUE INDEX `id_usuario_UNIQUE` (`id_usuario` ASC) VISIBLE,
  CONSTRAINT `pontuacoes_ibfk_1`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `db_ise`.`usuarios` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`representantes_classes`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`representantes_classes` (
  `id_coordenador` INT NOT NULL,
  `id_classe` INT NOT NULL,
  PRIMARY KEY (`id_coordenador`, `id_classe`),
  INDEX `id_classe` (`id_classe` ASC) VISIBLE,
  CONSTRAINT `representantes_classes_ibfk_1`
    FOREIGN KEY (`id_coordenador`)
    REFERENCES `db_ise`.`usuarios` (`id`),
  CONSTRAINT `representantes_classes_ibfk_2`
    FOREIGN KEY (`id_classe`)
    REFERENCES `db_ise`.`classes` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`opcoes_enquete`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`opcoes_enquete` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `id_enquete` INT NOT NULL,
  `descricao` VARCHAR(150) NOT NULL,
  `ordem` INT NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `id_enquete` (`id_enquete` ASC) VISIBLE,
  UNIQUE INDEX `ordem_UNIQUE` (`ordem` ASC) VISIBLE,
  CONSTRAINT `respostas_enquete_ibfk_1`
    FOREIGN KEY (`id_enquete`)
    REFERENCES `db_ise`.`enquetes` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`usuarios_classes`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`usuarios_classes` (
  `id_usuario` INT NOT NULL,
  `id_classe` INT NOT NULL,
  PRIMARY KEY (`id_usuario`, `id_classe`),
  INDEX `id_classe` (`id_classe` ASC) VISIBLE,
  UNIQUE INDEX `usuario_classe` (`id_usuario` ASC, `id_classe` ASC) VISIBLE,
  CONSTRAINT `usuarios_classes_ibfk_1`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `db_ise`.`usuarios` (`id`),
  CONSTRAINT `usuarios_classes_ibfk_2`
    FOREIGN KEY (`id_classe`)
    REFERENCES `db_ise`.`classes` (`id`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `db_ise`.`respostas_enquete`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`respostas_enquete` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `id_usuarios` INT NOT NULL,
  `id_enquetes` INT NOT NULL,
  `opcoes_enquete_id` INT NOT NULL,
  PRIMARY KEY (`id`, `id_usuarios`, `opcoes_enquete_id`),
  INDEX `fk_respostas_enquete_usuarios1_idx` (`id_usuarios` ASC) VISIBLE,
  INDEX `fk_respostas_enquete_enquetes1_idx` (`id_enquetes` ASC) VISIBLE,
  INDEX `fk_respostas_enquete_opcoes_enquete1_idx` (`opcoes_enquete_id` ASC) INVISIBLE,
  UNIQUE INDEX `usuarios_enquetes_voto` (`id_usuarios` ASC, `id_enquetes` ASC) VISIBLE,
  CONSTRAINT `fk_respostas_enquete_usuarios1`
    FOREIGN KEY (`id_usuarios`)
    REFERENCES `db_ise`.`usuarios` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_respostas_enquete_enquetes1`
    FOREIGN KEY (`id_enquetes`)
    REFERENCES `db_ise`.`enquetes` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_respostas_enquete_opcoes_enquete1`
    FOREIGN KEY (`opcoes_enquete_id`)
    REFERENCES `db_ise`.`opcoes_enquete` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION)
ENGINE = InnoDB;


-- -----------------------------------------------------
-- Table `db_ise`.`cronograma_dia`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`cronograma_dia` (
  `id` INT NOT NULL,
  `dia_semana` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `dia_semana_UNIQUE` (`dia_semana` ASC) VISIBLE)
ENGINE = InnoDB;


-- -----------------------------------------------------
-- Table `db_ise`.`cronograma`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `db_ise`.`cronograma` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `classes_id` INT NOT NULL,
  `materias_id` INT NOT NULL,
  `cronograma_dia_id` INT NOT NULL,
  `ordem` INT NOT NULL,
  PRIMARY KEY (`id`, `classes_id`, `materias_id`, `cronograma_dia_id`),
  INDEX `fk_cronograma_classes1_idx` (`classes_id` ASC) VISIBLE,
  INDEX `fk_cronograma_materias1_idx` (`materias_id` ASC) VISIBLE,
  INDEX `fk_cronograma_cronograma_dia1_idx` (`cronograma_dia_id` ASC) VISIBLE,
  UNIQUE INDEX `dia_aula_ordem` (`ordem` ASC, `classes_id` ASC, `cronograma_dia_id` ASC) VISIBLE,
  CONSTRAINT `fk_cronograma_classes1`
    FOREIGN KEY (`classes_id`)
    REFERENCES `db_ise`.`classes` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_cronograma_materias1`
    FOREIGN KEY (`materias_id`)
    REFERENCES `db_ise`.`materias` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_cronograma_cronograma_dia1`
    FOREIGN KEY (`cronograma_dia_id`)
    REFERENCES `db_ise`.`cronograma_dia` (`id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION)
ENGINE = InnoDB;


SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
