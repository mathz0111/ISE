CREATE DATABASE  IF NOT EXISTS `db_ise` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `db_ise`;
-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: db_ise
-- ------------------------------------------------------
-- Server version	26.7.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
SET @MYSQLDUMP_TEMP_LOG_BIN = @@SESSION.SQL_LOG_BIN;
SET @@SESSION.SQL_LOG_BIN= 0;

--
-- Table structure for table `classes`
--

DROP TABLE IF EXISTS `classes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `classes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome_curso` varchar(50) NOT NULL,
  `sigla_curso` varchar(20) NOT NULL,
  `serie` varchar(20) NOT NULL,
  `codigo_acesso` varchar(20) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo_acesso` (`codigo_acesso`),
  UNIQUE KEY `id_UNIQUE` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classes`
--

LOCK TABLES `classes` WRITE;
/*!40000 ALTER TABLE `classes` DISABLE KEYS */;
INSERT INTO `classes` VALUES (4,'Informática','INFO','3','INFO3-2026','2026-11-24 21:09:05'),(5,'Linguagens','LING','2','LING2-2026','2026-11-24 21:09:05'),(6,'Administração','ADM','1','ADM1-2026','2026-11-24 21:09:05');
/*!40000 ALTER TABLE `classes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `comunicados`
--

DROP TABLE IF EXISTS `comunicados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `comunicados` (
  `id` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(100) NOT NULL,
  `descricao` text NOT NULL,
  `assunto` varchar(50) NOT NULL,
  `data_criacao` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `data_limite_visualizacao` datetime NOT NULL,
  `data_evento` date DEFAULT NULL,
  `turma_alvo` enum('A','B','AMBAS') NOT NULL DEFAULT 'AMBAS',
  `status` enum('Ativo','Encerrado') NOT NULL,
  `id_classe` int NOT NULL,
  `id_representante` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_classe` (`id_classe`),
  KEY `id_representante` (`id_representante`),
  CONSTRAINT `comunicados_ibfk_1` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`),
  CONSTRAINT `comunicados_ibfk_2` FOREIGN KEY (`id_representante`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `comunicados`
--

LOCK TABLES `comunicados` WRITE;
/*!40000 ALTER TABLE `comunicados` DISABLE KEYS */;
INSERT INTO `comunicados` VALUES (2,'Prova de Português','Prova\nAssunto: Romantismo','Prova','2026-11-24 21:27:59','2026-11-30 18:27:00','2026-11-30','AMBAS','Ativo',4,4);
/*!40000 ALTER TABLE `comunicados` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `comunicados_visualizacao`
--

DROP TABLE IF EXISTS `comunicados_visualizacao`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `comunicados_visualizacao` (
  `id_comunicado` int NOT NULL,
  `id_usuario` int NOT NULL,
  `visto` enum('Visto','Nao Visto') NOT NULL,
  `data_visualizacao` timestamp NOT NULL,
  PRIMARY KEY (`id_comunicado`,`id_usuario`),
  KEY `id_comunicado` (`id_comunicado`),
  KEY `id_usuario` (`id_usuario`),
  CONSTRAINT `comunicados_visualizacao_ibfk_1` FOREIGN KEY (`id_comunicado`) REFERENCES `comunicados` (`id`),
  CONSTRAINT `comunicados_visualizacao_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `comunicados_visualizacao`
--

LOCK TABLES `comunicados_visualizacao` WRITE;
/*!40000 ALTER TABLE `comunicados_visualizacao` DISABLE KEYS */;
/*!40000 ALTER TABLE `comunicados_visualizacao` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conteudos`
--

DROP TABLE IF EXISTS `conteudos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conteudos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(100) NOT NULL,
  `descricao` text NOT NULL,
  `data_postagem` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `id_materia` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_materia` (`id_materia`),
  CONSTRAINT `conteudos_ibfk_1` FOREIGN KEY (`id_materia`) REFERENCES `materias` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conteudos`
--

LOCK TABLES `conteudos` WRITE;
/*!40000 ALTER TABLE `conteudos` DISABLE KEYS */;
/*!40000 ALTER TABLE `conteudos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cronograma`
--

DROP TABLE IF EXISTS `cronograma`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cronograma` (
  `id` int NOT NULL AUTO_INCREMENT,
  `classes_id` int NOT NULL,
  `materias_id` int NOT NULL,
  `cronograma_dia_id` int NOT NULL,
  `ordem` int NOT NULL,
  `turma_alvo` enum('A','B','AMBAS') NOT NULL DEFAULT 'AMBAS',
  PRIMARY KEY (`id`),
  UNIQUE KEY `dia_aula_ordem_turma` (`ordem`,`classes_id`,`cronograma_dia_id`,`turma_alvo`),
  KEY `fk_cronograma_classes1_idx` (`classes_id`),
  KEY `fk_cronograma_materias1_idx` (`materias_id`),
  KEY `fk_cronograma_cronograma_dia1_idx` (`cronograma_dia_id`),
  CONSTRAINT `fk_cronograma_classes1` FOREIGN KEY (`classes_id`) REFERENCES `classes` (`id`),
  CONSTRAINT `fk_cronograma_cronograma_dia1` FOREIGN KEY (`cronograma_dia_id`) REFERENCES `cronograma_dia` (`id`),
  CONSTRAINT `fk_cronograma_materias1` FOREIGN KEY (`materias_id`) REFERENCES `materias` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cronograma`
--

LOCK TABLES `cronograma` WRITE;
/*!40000 ALTER TABLE `cronograma` DISABLE KEYS */;
INSERT INTO `cronograma` VALUES (35,4,3,1,1,'AMBAS');
/*!40000 ALTER TABLE `cronograma` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cronograma_dia`
--

DROP TABLE IF EXISTS `cronograma_dia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cronograma_dia` (
  `id` int NOT NULL,
  `dia_semana` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `dia_semana_UNIQUE` (`dia_semana`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cronograma_dia`
--

LOCK TABLES `cronograma_dia` WRITE;
/*!40000 ALTER TABLE `cronograma_dia` DISABLE KEYS */;
INSERT INTO `cronograma_dia` VALUES (3,'Quarta-feira'),(4,'Quinta-feira'),(1,'Segunda-feira'),(5,'Sexta-feira'),(2,'Terça-feira');
/*!40000 ALTER TABLE `cronograma_dia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enquetes`
--

DROP TABLE IF EXISTS `enquetes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `enquetes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `pergunta` text NOT NULL,
  `data_fim` datetime NOT NULL,
  `permite_multiplas` tinyint(1) NOT NULL DEFAULT '0',
  `status` enum('Aberta','Encerrada') NOT NULL,
  `id_classe` int NOT NULL,
  `id_representante` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_classe` (`id_classe`),
  KEY `id_representante` (`id_representante`),
  CONSTRAINT `enquetes_ibfk_1` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`),
  CONSTRAINT `enquetes_ibfk_2` FOREIGN KEY (`id_representante`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enquetes`
--

LOCK TABLES `enquetes` WRITE;
/*!40000 ALTER TABLE `enquetes` DISABLE KEYS */;
INSERT INTO `enquetes` VALUES (3,'Mascote do interclasse','2026-11-24 18:30:00',0,'Encerrada',4,4);
/*!40000 ALTER TABLE `enquetes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feedbacks`
--

DROP TABLE IF EXISTS `feedbacks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feedbacks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `mensagem` text NOT NULL,
  `data_envio` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `id_usuario` int NOT NULL,
  `id_classe` int NOT NULL,
  `visibilidade` enum('Publico','Privado') NOT NULL DEFAULT 'Privado',
  `likes` int NOT NULL DEFAULT '0',
  `dislikes` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `id_UNIQUE` (`id`),
  KEY `id_usuario` (`id_usuario`),
  KEY `id_classe` (`id_classe`),
  CONSTRAINT `feedbacks_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `feedbacks_ibfk_2` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feedbacks`
--

LOCK TABLES `feedbacks` WRITE;
/*!40000 ALTER TABLE `feedbacks` DISABLE KEYS */;
INSERT INTO `feedbacks` VALUES (3,'Acredito que o professor X está tendo atitudes equivocadas dentro de sala de aula','2026-11-24 21:30:46',3,4,'Privado',0,0),(4,'Gostaria de um cartaz anti-bulliyng no mural','2026-11-24 21:34:37',3,4,'Publico',1,0);
/*!40000 ALTER TABLE `feedbacks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feedbacks_dislikes`
--

DROP TABLE IF EXISTS `feedbacks_dislikes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feedbacks_dislikes` (
  `id_feedback` int NOT NULL,
  `id_usuario` int NOT NULL,
  `data_descurtida` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_feedback`,`id_usuario`),
  KEY `feedbacks_dislikes_usuario_fk` (`id_usuario`),
  CONSTRAINT `feedbacks_dislikes_feedback_fk` FOREIGN KEY (`id_feedback`) REFERENCES `feedbacks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `feedbacks_dislikes_usuario_fk` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feedbacks_dislikes`
--

LOCK TABLES `feedbacks_dislikes` WRITE;
/*!40000 ALTER TABLE `feedbacks_dislikes` DISABLE KEYS */;
/*!40000 ALTER TABLE `feedbacks_dislikes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feedbacks_leitura`
--

DROP TABLE IF EXISTS `feedbacks_leitura`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feedbacks_leitura` (
  `id_feedback` int NOT NULL,
  `data_leitura` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_feedback`),
  CONSTRAINT `feedbacks_leitura_feedback_fk` FOREIGN KEY (`id_feedback`) REFERENCES `feedbacks` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feedbacks_leitura`
--

LOCK TABLES `feedbacks_leitura` WRITE;
/*!40000 ALTER TABLE `feedbacks_leitura` DISABLE KEYS */;
/*!40000 ALTER TABLE `feedbacks_leitura` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feedbacks_likes`
--

DROP TABLE IF EXISTS `feedbacks_likes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feedbacks_likes` (
  `id_feedback` int NOT NULL,
  `id_usuario` int NOT NULL,
  `data_curtida` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_feedback`,`id_usuario`),
  KEY `feedbacks_likes_usuario_fk` (`id_usuario`),
  CONSTRAINT `feedbacks_likes_feedback_fk` FOREIGN KEY (`id_feedback`) REFERENCES `feedbacks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `feedbacks_likes_usuario_fk` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feedbacks_likes`
--

LOCK TABLES `feedbacks_likes` WRITE;
/*!40000 ALTER TABLE `feedbacks_likes` DISABLE KEYS */;
INSERT INTO `feedbacks_likes` VALUES (4,3,'2026-11-24 21:34:40');
/*!40000 ALTER TABLE `feedbacks_likes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `listas`
--

DROP TABLE IF EXISTS `listas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `listas` (
  `id` int NOT NULL AUTO_INCREMENT,
  `titulo` varchar(100) NOT NULL,
  `descricao` text NOT NULL,
  `data_fim` datetime DEFAULT NULL,
  `status` enum('Aberta','Encerrada') NOT NULL,
  `id_classe` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_classe` (`id_classe`),
  CONSTRAINT `listas_ibfk_1` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `listas`
--

LOCK TABLES `listas` WRITE;
/*!40000 ALTER TABLE `listas` DISABLE KEYS */;
/*!40000 ALTER TABLE `listas` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `materias`
--

DROP TABLE IF EXISTS `materias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `materias` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(50) NOT NULL,
  `id_classe` int NOT NULL,
  `professor` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_classe` (`id_classe`),
  CONSTRAINT `materias_ibfk_1` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `materias`
--

LOCK TABLES `materias` WRITE;
/*!40000 ALTER TABLE `materias` DISABLE KEYS */;
INSERT INTO `materias` VALUES (3,'Matemática',4,'Marineusa');
/*!40000 ALTER TABLE `materias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notificacoes`
--

DROP TABLE IF EXISTS `notificacoes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notificacoes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `mensagem` text NOT NULL,
  `data_envio` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `lida` enum('Lida','Nao Lida') NOT NULL,
  `id_usuario` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_usuario` (`id_usuario`),
  CONSTRAINT `notificacoes_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notificacoes`
--

LOCK TABLES `notificacoes` WRITE;
/*!40000 ALTER TABLE `notificacoes` DISABLE KEYS */;
/*!40000 ALTER TABLE `notificacoes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `opcoes_enquete`
--

DROP TABLE IF EXISTS `opcoes_enquete`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `opcoes_enquete` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_enquete` int NOT NULL,
  `descricao` varchar(150) NOT NULL,
  `ordem` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `enquete_ordem_UNIQUE` (`id_enquete`,`ordem`),
  KEY `id_enquete` (`id_enquete`),
  CONSTRAINT `respostas_enquete_ibfk_1` FOREIGN KEY (`id_enquete`) REFERENCES `enquetes` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `opcoes_enquete`
--

LOCK TABLES `opcoes_enquete` WRITE;
/*!40000 ALTER TABLE `opcoes_enquete` DISABLE KEYS */;
INSERT INTO `opcoes_enquete` VALUES (7,3,'Lobo',1),(8,3,'Aranha',2),(9,3,'Arara',3),(10,3,'Pantera',4);
/*!40000 ALTER TABLE `opcoes_enquete` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pagamentos`
--

DROP TABLE IF EXISTS `pagamentos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pagamentos` (
  `id_lista` int NOT NULL,
  `id_usuario` int NOT NULL,
  `status` enum('Pago','Metade','Pendente') DEFAULT NULL,
  PRIMARY KEY (`id_lista`,`id_usuario`),
  KEY `id_usuario` (`id_usuario`),
  CONSTRAINT `pagamentos_ibfk_1` FOREIGN KEY (`id_lista`) REFERENCES `listas` (`id`),
  CONSTRAINT `pagamentos_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pagamentos`
--

LOCK TABLES `pagamentos` WRITE;
/*!40000 ALTER TABLE `pagamentos` DISABLE KEYS */;
/*!40000 ALTER TABLE `pagamentos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8 */;
CREATE TABLE `password_reset_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `id_usuario` int NOT NULL,
  `token_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expira_em` datetime NOT NULL,
  `criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `usado_em` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_password_reset_token_hash` (`token_hash`),
  KEY `idx_password_reset_user_status` (`id_usuario`,`usado_em`),
  KEY `idx_password_reset_expiry` (`expira_em`),
  CONSTRAINT `fk_password_reset_tokens_usuario`
    FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pontuacao_eventos`
--

DROP TABLE IF EXISTS `pontuacao_eventos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pontuacao_eventos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_usuario` int NOT NULL,
  `id_classe` int NOT NULL,
  `tipo_acao` varchar(50) NOT NULL,
  `id_referencia` int NOT NULL,
  `pontos` int NOT NULL,
  `data_registro` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `evento_pontuacao_unico` (`id_usuario`,`id_classe`,`tipo_acao`,`id_referencia`),
  KEY `evento_pontuacao_classe` (`id_classe`,`pontos`),
  CONSTRAINT `pontuacao_eventos_classe_fk` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`),
  CONSTRAINT `pontuacao_eventos_usuario_fk` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pontuacao_eventos`
--

LOCK TABLES `pontuacao_eventos` WRITE;
/*!40000 ALTER TABLE `pontuacao_eventos` DISABLE KEYS */;
INSERT INTO `pontuacao_eventos` VALUES (10,3,4,'ENTRADA_SALA',4,2,'2026-11-24 21:10:10'),(11,4,4,'ENTRADA_SALA',4,2,'2026-11-24 21:24:02');
/*!40000 ALTER TABLE `pontuacao_eventos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pontuacoes`
--

DROP TABLE IF EXISTS `pontuacoes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pontuacoes` (
  `id_usuario` int NOT NULL,
  `id_classe` int NOT NULL,
  `pontos` int DEFAULT '0',
  PRIMARY KEY (`id_usuario`,`id_classe`),
  KEY `id_classe` (`id_classe`),
  CONSTRAINT `pontuacoes_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `pontuacoes_ibfk_2` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pontuacoes`
--

LOCK TABLES `pontuacoes` WRITE;
/*!40000 ALTER TABLE `pontuacoes` DISABLE KEYS */;
INSERT INTO `pontuacoes` VALUES (3,4,2),(4,4,2);
/*!40000 ALTER TABLE `pontuacoes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `representantes_classes`
--

DROP TABLE IF EXISTS `representantes_classes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `representantes_classes` (
  `id_usuario` int NOT NULL,
  `id_classe` int NOT NULL,
  PRIMARY KEY (`id_usuario`,`id_classe`),
  KEY `id_classe` (`id_classe`),
  CONSTRAINT `representantes_classes_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `representantes_classes_ibfk_2` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `representantes_classes`
--

LOCK TABLES `representantes_classes` WRITE;
/*!40000 ALTER TABLE `representantes_classes` DISABLE KEYS */;
INSERT INTO `representantes_classes` VALUES (4,4);
/*!40000 ALTER TABLE `representantes_classes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `representantes_configurados`
--

DROP TABLE IF EXISTS `representantes_configurados`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `representantes_configurados` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(100) NOT NULL,
  `id_classe` int NOT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_representante_email_classe` (`email`,`id_classe`),
  KEY `idx_representante_classe` (`id_classe`),
  CONSTRAINT `fk_representante_configurado_classe` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `representantes_configurados`
--

LOCK TABLES `representantes_configurados` WRITE;
/*!40000 ALTER TABLE `representantes_configurados` DISABLE KEYS */;
INSERT INTO `representantes_configurados` VALUES (2,'representante@email.com',4,1,'2026-11-24 21:23:07');
/*!40000 ALTER TABLE `representantes_configurados` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `respostas_enquete`
--

DROP TABLE IF EXISTS `respostas_enquete`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `respostas_enquete` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_usuarios` int NOT NULL,
  `id_enquetes` int NOT NULL,
  `opcoes_enquete_id` int NOT NULL,
  PRIMARY KEY (`id`,`id_usuarios`,`opcoes_enquete_id`),
  UNIQUE KEY `usuarios_enquetes_opcao` (`id_usuarios`,`id_enquetes`,`opcoes_enquete_id`),
  KEY `fk_respostas_enquete_usuarios1_idx` (`id_usuarios`),
  KEY `fk_respostas_enquete_enquetes1_idx` (`id_enquetes`),
  KEY `fk_respostas_enquete_opcoes_enquete1_idx` (`opcoes_enquete_id`) /*!80000 INVISIBLE */,
  CONSTRAINT `fk_respostas_enquete_enquetes1` FOREIGN KEY (`id_enquetes`) REFERENCES `enquetes` (`id`),
  CONSTRAINT `fk_respostas_enquete_opcoes_enquete1` FOREIGN KEY (`opcoes_enquete_id`) REFERENCES `opcoes_enquete` (`id`),
  CONSTRAINT `fk_respostas_enquete_usuarios1` FOREIGN KEY (`id_usuarios`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `respostas_enquete`
--

LOCK TABLES `respostas_enquete` WRITE;
/*!40000 ALTER TABLE `respostas_enquete` DISABLE KEYS */;
/*!40000 ALTER TABLE `respostas_enquete` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `senha` varchar(255) NOT NULL,
  `telefone` varchar(15) NOT NULL,
  `turma` enum('A','B','SEM_SEPARACAO') NOT NULL DEFAULT 'SEM_SEPARACAO',
  `foto_perfil` longtext,
  `preferencias_acessibilidade` longtext,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `id_UNIQUE` (`id`),
  UNIQUE KEY `telefone_UNIQUE` (`telefone`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios`
--

LOCK TABLES `usuarios` WRITE;
/*!40000 ALTER TABLE `usuarios` DISABLE KEYS */;
INSERT INTO `usuarios` VALUES (3,'Aluno 1','aluno1@email.com','$2b$10$24JUhuf/OsVGtkyTYtNVJ.K/X6BgSotHyNkozLKsIizhY4x1pp1ly','(99) 99999-9999','SEM_SEPARACAO',NULL,NULL,'2026-11-24 21:07:22','2026-11-24 21:07:22'),(4,'Representante','representante@email.com','$2b$10$toffGGax4WnzPFJHlMoD4OGt9.UrRhF2cIZEIK9uy/YxoNYMV.Fbe','(88) 88888-8888','SEM_SEPARACAO',NULL,NULL,'2026-11-24 21:19:57','2026-11-24 21:25:58');
/*!40000 ALTER TABLE `usuarios` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuarios_classes`
--

DROP TABLE IF EXISTS `usuarios_classes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios_classes` (
  `id_usuario` int NOT NULL,
  `id_classe` int NOT NULL,
  PRIMARY KEY (`id_usuario`,`id_classe`),
  UNIQUE KEY `usuario_classe` (`id_usuario`,`id_classe`),
  KEY `id_classe` (`id_classe`),
  CONSTRAINT `usuarios_classes_ibfk_1` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`id`),
  CONSTRAINT `usuarios_classes_ibfk_2` FOREIGN KEY (`id_classe`) REFERENCES `classes` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuarios_classes`
--

LOCK TABLES `usuarios_classes` WRITE;
/*!40000 ALTER TABLE `usuarios_classes` DISABLE KEYS */;
INSERT INTO `usuarios_classes` VALUES (3,4),(4,4);
/*!40000 ALTER TABLE `usuarios_classes` ENABLE KEYS */;
UNLOCK TABLES;
SET @@SESSION.SQL_LOG_BIN = @MYSQLDUMP_TEMP_LOG_BIN;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-24 18:36:31
