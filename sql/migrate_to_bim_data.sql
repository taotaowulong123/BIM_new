-- ============================================================================
-- 将 bim_element_property 从 honey2024 迁移到 bim_data
-- ----------------------------------------------------------------------------
-- 安全顺序：
--   1. 创建新库 bim_data
--   2. 复制表结构 + 全部数据
--   3. 校验行数一致
--   4. 启动 Spring Boot 验证新库可访问后，再手动执行最后一步 DROP
-- ============================================================================

-- 1. 创建新库
CREATE DATABASE IF NOT EXISTS `bim_data`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- 2. 在新库中按原结构建表（含索引）
CREATE TABLE IF NOT EXISTS `bim_data`.`bim_element_property` (
    `id` INT NOT NULL AUTO_INCREMENT,
    `model_id` VARCHAR(100) NOT NULL COMMENT '模型标识，区分不同GLB模型',
    `element_id` INT NOT NULL COMMENT 'Revit ElementID',
    `unique_id` VARCHAR(100) DEFAULT NULL COMMENT 'Revit UniqueId',
    `name` VARCHAR(200) DEFAULT NULL COMMENT '构件名称',
    `properties` TEXT DEFAULT NULL COMMENT '属性信息 [{GroupName, Parameters: [{name, value}]}]',
    PRIMARY KEY (`id`),
    INDEX `idx_model_element` (`model_id`, `element_id`),
    INDEX `idx_unique_id` (`unique_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='BIM构件属性信息表';

-- 3. 复制数据
INSERT INTO `bim_data`.`bim_element_property`
SELECT * FROM `honey2024`.`bim_element_property`;

-- 4. 行数校验（两条 SELECT 数字必须一致才能继续）
SELECT COUNT(*) AS honey2024_count FROM `honey2024`.`bim_element_property`;
SELECT COUNT(*) AS bim_data_count  FROM `bim_data`.`bim_element_property`;

-- ============================================================================
-- 下面这条 DROP 先不执行！
-- 等改完 Spring Boot 实体类的 @TableName，重启服务，确认前端点击构件能正常
-- 查到属性后，再回来手动执行：
-- ============================================================================
-- DROP TABLE `honey2024`.`bim_element_property`;
