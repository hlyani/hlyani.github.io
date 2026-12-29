# MySQL 部署与连接配置

连接异常先核对客户端来源、数据库监听地址和账号授权范围。登录后用 `SELECT USER(), CURRENT_USER(), DATABASE();` 比较连接身份、匹配的授权账号与当前数据库。远程应用使用独立的最小权限账号，不建议直接开放 root 远程登录。

## 1、允许远程访问

MySQL 5.7 及以前可直接在 GRANT 中带密码；8.0 起 `GRANT ... IDENTIFIED BY` 已移除，要先建用户再授权。

```sql
-- MySQL 5.7 及以前
GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' IDENTIFIED BY '<密码>' WITH GRANT OPTION;
FLUSH PRIVILEGES;

-- MySQL 8.0+
CREATE USER 'root'@'%' IDENTIFIED BY '<密码>';
GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' WITH GRANT OPTION;
FLUSH PRIVILEGES;
```

再修改监听地址（默认常为 127.0.0.1）：

```bash
vim /etc/mysql/my.cnf
# [mysqld] 段设置 bind-address = 0.0.0.0（或注释掉 bind-address = 127.0.0.1）

service mysql restart
```

## 2、修改密码

正常修改（5.7+ 推荐 ALTER USER；`password()` 函数与 user 表 password 列在 5.7/8.0 中已先后移除）：

```sql
ALTER USER 'root'@'localhost' IDENTIFIED BY '<新密码>';
FLUSH PRIVILEGES;
```

忘记 root 密码（旧文为 Windows 步骤，Linux 同理）：

1. 关闭正在运行的 MySQL 服务。
2. 以跳过权限表的方式启动：`mysqld --skip-grant-tables`（可加 `--skip-networking` 防止外部连入）。Windows 下在 mysql\bin 目录执行，该窗口会被占用。
3. 另开一个终端，输入 `mysql` 连接，出现 MySQL 提示符。
4. 先 `FLUSH PRIVILEGES;` 重新加载权限表，再改密码：`ALTER USER 'root'@'localhost' IDENTIFIED BY '<新密码>';`（5.6 及以前改为更新 mysql.user 表的 password 列，用 PASSWORD() 函数生成新密码哈希）。
5. `FLUSH PRIVILEGES;` 后 `quit` 退出，停掉临时进程并正常重启服务。

## 3、使用 docker 创建 mysql 服务

下例实际运行的是 MariaDB（兼容 MySQL 协议，仍支持 GRANT 带密码写法）：

```bash
docker run -itd --name mariadb --restart=always -v /opt/mysql:/etc/mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD='<密码>' mariadb
```

```sql
GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' IDENTIFIED BY '<密码>' WITH GRANT OPTION;
FLUSH PRIVILEGES;
```

```bash
mysql -h 127.0.0.1 -u root -p'<密码>'
```

## 4、my.cnf 常用配置

```ini
[mysqld]
    expire_logs_days=7
    max_connections=1000
    max_user_connections=500
    wait_timeout=30
    interactive_timeout=30
```

> `expire_logs_days` 在 MySQL 8.0 中已弃用，改用 `binlog_expire_logs_seconds`。`wait_timeout=30` 较激进，按业务连接空闲时间调整。

## 5、数据库修复

现象：`ib_logfile0`、`ib_logfile1` 损坏导致 InnoDB 无法启动。在 my.cnf 的 `[mysqld]` 段临时设置：

```ini
[mysqld]
innodb_force_recovery=6
```

> 警告：从 1 开始逐级尝试，能启动导出即止；4 及以上可能永久损坏数据，6 仅用于抢救性导出数据。导出后应重建实例并去掉该参数。

## 6、命令

```sql
SELECT * FROM tasks LIMIT 10;
SHOW CREATE TABLE tasks;
SELECT COUNT(*) FROM tasks;
```

```sql
SELECT
  JSON_UNQUOTE(
    JSON_EXTRACT(CAST(tasks AS JSON), '$[*].task')
  ) AS task_list
FROM tasks
WHERE id = 187;

SELECT
  JSON_LENGTH(
    JSON_EXTRACT(CAST(tasks AS JSON), '$[*].task')
  ) AS task_count
FROM tasks
WHERE id = 187;
```
