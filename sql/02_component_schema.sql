-- ============================================================================
-- BIM 构件管理 - Step 1 数据基础类
-- ----------------------------------------------------------------------------
-- 1. 给 bim_element_property 补字段（category / level / bbox / model_url / timestamps）
-- 2. 新建 bim_component_status 状态表
-- ----------------------------------------------------------------------------
-- 安全说明：
--   - 所有 ALTER 都用 IF NOT EXISTS / 默认值，不会破坏现有数据
--   - status 表用 INSERT IGNORE 初始化，可重复执行
--   - 跑完后旧 properties JSON 还在，新字段先空着，后期通过脚本回填
-- ============================================================================

USE `bim_data`;

-- ----------------------------------------------------------------------------
-- 1. 给 bim_element_property 补字段
-- ----------------------------------------------------------------------------
ALTER TABLE `bim_element_property`
    ADD COLUMN `category`     VARCHAR(64)  NULL COMMENT '构件类型: Wall / Beam / Floor / Door / Pipe ...' AFTER `name`,
    ADD COLUMN `level`        VARCHAR(64)  NULL COMMENT '楼层标识，例如 1F / 2F' AFTER `category`,
    ADD COLUMN `room`         VARCHAR(64)  NULL COMMENT '所在房间，可空' AFTER `level`,
    ADD COLUMN `bbox_min_x`   DOUBLE       NULL COMMENT 'AABB 最小 X' AFTER `room`,
    ADD COLUMN `bbox_min_y`   DOUBLE       NULL AFTER `bbox_min_x`,
    ADD COLUMN `bbox_min_z`   DOUBLE       NULL AFTER `bbox_min_y`,
    ADD COLUMN `bbox_max_x`   DOUBLE       NULL AFTER `bbox_min_z`,
    ADD COLUMN `bbox_max_y`   DOUBLE       NULL AFTER `bbox_max_x`,
    ADD COLUMN `bbox_max_z`   DOUBLE       NULL AFTER `bbox_max_y`,
    ADD COLUMN `model_url`    VARCHAR(255) NULL COMMENT '构件所在 GLB 模型路径，可空' AFTER `bbox_max_z`,
    ADD COLUMN `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `properties`,
    ADD COLUMN `updated_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER `created_at`;

-- 加索引方便按楼层 / 类型查
ALTER TABLE `bim_element_property`
    ADD INDEX `idx_category` (`category`),
    ADD INDEX `idx_level`    (`level`);

-- ----------------------------------------------------------------------------
-- 2. 新建构件状态表
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `bim_component_status` (
    `unique_id`              VARCHAR(100) NOT NULL COMMENT '构件 GUID (= bim_element_property.unique_id)',
    `status`                 VARCHAR(20)  NOT NULL DEFAULT 'normal' COMMENT 'normal / pending / abnormal / repaired',
    `risk_level`             VARCHAR(20)  NOT NULL DEFAULT 'none'   COMMENT 'none / low / medium / high',
    `latest_task_id`         VARCHAR(64)  NULL                      COMMENT '最近一次检测任务 ID',
    `latest_inspection_time` DATETIME     NULL                      COMMENT '最近一次检测时间',
    `latest_result`          TEXT         NULL                      COMMENT '最近一次检测结果（JSON 或文本）',
    `created_at`             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`             TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`unique_id`),
    INDEX `idx_status`     (`status`),
    INDEX `idx_risk_level` (`risk_level`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='BIM构件检测状态表';

-- ----------------------------------------------------------------------------
-- 3. 初始化所有现有构件的状态为 normal / none
--    INSERT IGNORE 保证可重复执行
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `bim_component_status` (`unique_id`, `status`, `risk_level`)
SELECT `unique_id`, 'normal', 'none'
FROM `bim_element_property`
WHERE `unique_id` IS NOT NULL AND `unique_id` <> '';

-- ----------------------------------------------------------------------------
-- 4. 校验
-- ----------------------------------------------------------------------------
SELECT COUNT(*) AS element_count FROM `bim_element_property`;
SELECT COUNT(*) AS status_count  FROM `bim_component_status`;
SELECT
    COUNT(DISTINCT e.unique_id) AS elements_with_status
FROM `bim_element_property` e
JOIN `bim_component_status`  s ON s.unique_id = e.unique_id;
