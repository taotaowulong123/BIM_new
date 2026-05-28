CREATE TABLE IF NOT EXISTS bim_data.bim_inspection_task (
    task_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    title         VARCHAR(200)  NOT NULL,
    target_guids  JSON          NOT NULL COMMENT '目标构件GUID列表',
    inspect_types JSON          NOT NULL COMMENT '检测内容列表，如["裂缝","渗漏"]',
    assignee      VARCHAR(100)  DEFAULT NULL,
    device_type   VARCHAR(20)   DEFAULT NULL COMMENT 'MR/phone/robot/drone',
    source        VARCHAR(20)   NOT NULL DEFAULT 'manual' COMMENT 'manual/auto/field',
    task_status   VARCHAR(20)   NOT NULL DEFAULT 'created' COMMENT 'created/dispatched/in_progress/done/closed',
    deadline      DATETIME      DEFAULT NULL,
    created_by    VARCHAR(100)  DEFAULT NULL,
    remark        TEXT          DEFAULT NULL,
    created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_task_status (task_status),
    INDEX idx_created_by (created_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
