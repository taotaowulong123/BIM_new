-- BIM 构件属性表
CREATE TABLE IF NOT EXISTS `bim_element_property` (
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
