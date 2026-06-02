CREATE TABLE IF NOT EXISTS bim_data.bim_inspection_record (
    record_id    BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id      BIGINT       NOT NULL,
    target_guid  VARCHAR(100) NOT NULL COMMENT '目标构件GUID',
    inspector    VARCHAR(100) DEFAULT NULL COMMENT '检测人/现场端操作人',
    verdict      VARCHAR(20)  NOT NULL DEFAULT 'normal' COMMENT 'normal/abnormal/repaired',
    defect_types JSON         DEFAULT NULL COMMENT '缺陷类型列表',
    risk_level   VARCHAR(20)  NOT NULL DEFAULT 'none' COMMENT 'none/low/medium/high',
    description  TEXT         DEFAULT NULL,
    media_urls   JSON         DEFAULT NULL COMMENT '检测图片/视频URL列表',
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_record_guid (target_guid),
    INDEX idx_record_task (task_id),
    INDEX idx_record_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='BIM构件检测历史记录';

CREATE TABLE IF NOT EXISTS bim_data.bim_inspection_metrics (
    metric_id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id              BIGINT       NOT NULL,
    target_guid          VARCHAR(100) NOT NULL,
    experiment_mode      VARCHAR(20)  NOT NULL DEFAULT 'compressed' COMMENT 'original/compressed',
    original_size        BIGINT       DEFAULT 0 COMMENT '原始采集文件总字节数',
    compressed_size      BIGINT       DEFAULT 0 COMMENT '实际上传文件总字节数',
    compression_ratio    DOUBLE       DEFAULT 0 COMMENT '压缩后大小/原始大小',
    compress_time        BIGINT       DEFAULT 0 COMMENT '现场端压缩耗时ms',
    upload_time          BIGINT       DEFAULT 0 COMMENT '现场端上传耗时ms',
    backend_save_time    BIGINT       DEFAULT 0 COMMENT '后端文件保存耗时ms',
    backend_process_time BIGINT       DEFAULT 0 COMMENT '后端处理耗时ms',
    db_write_time        BIGINT       DEFAULT 0 COMMENT '数据库写入耗时ms',
    web_display_time     BIGINT       DEFAULT 0 COMMENT 'Web端显示延迟ms',
    created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_metrics_guid (target_guid),
    INDEX idx_metrics_task (task_id),
    INDEX idx_metrics_mode (experiment_mode),
    INDEX idx_metrics_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='现场数据轻量化指标记录';

SET @backend_save_time_exists := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = 'bim_data'
      AND TABLE_NAME = 'bim_inspection_metrics'
      AND COLUMN_NAME = 'backend_save_time'
);

SET @backend_save_time_sql := IF(
    @backend_save_time_exists = 0,
    'ALTER TABLE bim_data.bim_inspection_metrics ADD COLUMN backend_save_time BIGINT DEFAULT 0 COMMENT ''后端文件保存耗时ms'' AFTER upload_time',
    'SELECT ''backend_save_time already exists'''
);

PREPARE backend_save_time_stmt FROM @backend_save_time_sql;
EXECUTE backend_save_time_stmt;
DEALLOCATE PREPARE backend_save_time_stmt;
