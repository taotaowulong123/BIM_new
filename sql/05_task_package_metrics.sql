CREATE TABLE IF NOT EXISTS bim_data.bim_task_package_metrics (
    metric_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id         BIGINT       NOT NULL,
    target_guid     VARCHAR(100) NOT NULL,
    package_type    VARCHAR(20)  NOT NULL COMMENT 'full_floor/task_local',
    component_count INT          NOT NULL DEFAULT 0 COMMENT '任务包包含构件数量',
    model_size      BIGINT       NOT NULL DEFAULT 0 COMMENT '模型包字节数',
    download_time   BIGINT       NOT NULL DEFAULT 0 COMMENT '下载耗时ms',
    load_time       BIGINT       NOT NULL DEFAULT 0 COMMENT '加载耗时ms',
    memory_usage    BIGINT       NOT NULL DEFAULT 0 COMMENT '估算内存占用bytes',
    fps             DOUBLE       NULL COMMENT '前端实测平均FPS',
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pkg_task (task_id),
    INDEX idx_pkg_guid (target_guid),
    INDEX idx_pkg_type (package_type),
    INDEX idx_pkg_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='MR模型任务包轻量化指标记录';

SET @has_fps := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = 'bim_data'
      AND TABLE_NAME = 'bim_task_package_metrics'
      AND COLUMN_NAME = 'fps'
);
SET @ddl := IF(
    @has_fps = 0,
    'ALTER TABLE bim_data.bim_task_package_metrics ADD COLUMN fps DOUBLE NULL COMMENT ''前端实测平均FPS'' AFTER memory_usage',
    'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
