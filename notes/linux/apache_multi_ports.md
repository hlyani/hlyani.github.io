# Apache 多端口与虚拟主机

`Listen` 决定 Apache 监听哪些端口，`VirtualHost` 决定命中哪个站点。先用 `apachectl -t` 检查语法，再用 `apachectl -S` 比较各地址和端口对应的虚拟主机。

## 1、新建配置文件

```bash
touch /etc/apache2/sites-available/packages.conf
```

## 2、编辑配置文件(/etc/apache2/sites-available/packages.conf)

`/etc/apache2/sites-available/packages.conf`

```text
Listen 81

<VirtualHost *:81>
    ServerAdmin webmaster@localhost

    DocumentRoot /mnt/ramdisk
    <Directory />
        Options FollowSymLinks
        AllowOverride None
    </Directory>

    ErrorLog /var/log/apache2/error.log

    # Possible values include: debug, info, notice, warn, error, crit,
    # alert, emerg.
    LogLevel warn

    CustomLog /var/log/apache2/access.log combined

</VirtualHost>
```

## 3、链接

```bash
ln -s /etc/apache2/sites-available/packages.conf /etc/apache2/sites-enabled
```

## 4、在 apache 配置文件中（/etc/apache2/apache2.conf），添加如下内容

`/etc/apache2/apache2.conf`

```text
<Directory /mnt>
        Options Indexes FollowSymLinks
        AllowOverride None
        Require all granted
</Directory>
```

## 5、重启 apache 服务

```bash
service apache2 restart
```