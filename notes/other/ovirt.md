# oVirt 安装与编译

先确认问题发生在 Engine 管理服务还是 VDSM 主机代理。这里保留旧开发环境的构建与启动记录，生产环境的身份集成、备份和恢复见 [oVirt 运维](ovirt_admin.md)。

## 一、介绍

> oVirt 是一个开源的服务器虚拟化管理平台（Red Hat Virtualization 的上游社区项目），部署在操作系统（CentOS、Red Hat Enterprise Linux）之上。

### 1、oVirt-engine

> Engine 允许你配置网络、存储、节点还有镜像，也提供了命令行工具 ovirt-engine-cli 和很实用的 API（ovirt-engine-api），包含 python 包装器，这个 wrapper 可以允许开发者整合功能到第三方的 shell 脚本中管理。

### 2、VDSM

> 虚拟桌面与服务器管理守护进程（Virtual Desktop and Server Manager）运行在各虚拟化主机（节点）上，允许 oVirt Engine 远程部署、启动、停止和监控主机上的虚拟机。

### 3、oVirt-node

> oVirt Node 是安装在物理服务器上的精简操作系统镜像，专门用作虚拟化主机；也可以给标准发行版的 Linux 安装 VDSM 和其他依赖，把它转换成一个节点，通过 ovirt-engine 管理。

### 4、dwh and reports

> 对于ovirt-engine，报告和数据仓库的这个组件是可选择的，并且是分别封装和开发的。

### 5、基本概念

* 数据中心：数据中心是所有物理资源和逻辑资源的最大容器单位，它是所有虚拟机，存储，和网络的集合。

* 集群： 一个集群指的是物理主机的集合，在这里，主机可以看做是虚拟机的资源池。在同一个集群中的主机共享相同的网络和存储架构，而且集群中的虚拟机可以在属于该集群的不同的主机之间迁移。

* 逻辑网络：逻辑网络是物理网络在逻辑上的表示，它把网络负载根据管理流量，主机流量，存储流量和虚拟机的流量分组，从而更好的实现网络的管理和流量的分离。

* 主机：主机就是物理上的服务器，虚拟机在主机上运行。一个主机可以运行一个或者多个虚拟机，正如上面提到的，是主机组成了集群。在一个集群中的虚拟机可以在不同的主机间迁移。

* 存储池：存储池是一个逻辑上的概念，包含同一种存储类型的仓库，比如 iSCSI，Fibre Channel，NFS，或者 POSIX。每一种存储池都可以包含几个同类型的存储域，用来存储虚拟机镜像，ISO 文件，或者是用来导入/导出存储域。

* 虚拟机：虚拟机就像实际的机器一样，有自己的硬件(CPU，内存等)，包含操作系统和一系列应用软件。 EayunOS 系统中的虚拟机有两种: 虚拟桌面和虚拟服务器。多个同样的虚拟机能同时快速的在一个池里面创建。注意，虚拟机的创建，管理，删除等操作只能被超级用户和授予相关权限的用户执行。

* 模板：模板是一种虚拟机模型，这种模型预先定义了虚拟机的很多内容，比如操作系统等。通过模板，可以在简单的一个操作中以最快的方式创建大量的虚拟机。

* 虚拟机池：虚拟机池是指一组相同的虚拟机的集合。对一些特定的目的，虚拟机池很有用。比如不同部门虚拟机使用的划分，一个池给市场部门用，另一个池给研发部门用，等等。

* 快照：快照是指某一个时间点虚拟机操作系统的所有内容的一个状态。快照有很多用途，比如在升级虚拟机或者修改虚拟机内容的时候，可以建立一个快照，当升级完系统出问题的时候，可以用快照恢复到之前的状态。

* 用户类型：系统支持不同级别的管理员和用户权限。系统管理员管理物理资源，比如数据中心，主机，存储资源等。是系统管理员建立的虚拟机池和虚拟机，用户具有访问这些虚拟机的能力。

* 事件和监控：报警，警告和其它关于系统的通知可以帮助系统管理员更好的了解整个系统的性能和资源的状态。

* 报表：从基于 JasperReports 的报表模块，或是数据库产生需要的报表。用户也可以使用任何支持 SQL 语句的查询工具查询包含主机，虚拟机和存储等的监控数据。

## 二、系统要求

| 资源              | 最小要求       |
| ----------------- | -------------- |
| CPU               | 2核            |
| Memory            | >4GB           |
| Hard Disk         | >25G           |
| Network Interface | >1张 ， >1Gbps |

## 三、安装

[oVirt 安装文档](https://www.ovirt.org/documentation/)

### 1、安装ovirt-engine相关软件

```bash
yum -y install http://resources.ovirt.org/pub/yum-repo/ovirt-release43.rpm
yum -y update
yum -y install nfs-utils ovirt-engine
```

### 2、配置ovirt-engine

```bash
engine-setup
```

### 3、连接到管理员界面

> 在浏览器输入地址，https://your-manager-fqdn/ovirt-engine，第一次登陆用户名admin。

登录用户名为 admin@internal，访问地址如 http://myovirt:80/ovirt-engine 或 https://myovirt:443/ovirt-engine。需要别名访问时配置备用 FQDN：

```bash
vim /etc/ovirt-engine/engine.conf.d/99-custom-sso-setup.conf
```

```text
SSO_ALTERNATE_ENGINE_FQDNS="alias1.example.com alias2.example.com"
```

### 4、添加存储

```bash
systemctl start rpcbind
systemctl enable rpcbind

mkdir /iso /data /import_export
chown -R vdsm:kvm /iso
chown -R vdsm:kvm /data
chown -R vdsm:kvm /import_export
```

在 exports 中添加相关内容（anonuid/anongid 36 对应 vdsm:kvm）：

```bash
vim /etc/exports
vim /etc/exports.d/ovirt-engine-iso-domain.exports
```

```text
/iso            *(rw,sync,no_subtree_check,all_squash,anonuid=36,anongid=36)
/data           *(rw,sync,no_subtree_check,all_squash,anonuid=36,anongid=36)
/import_export  *(rw,sync,no_subtree_check,all_squash,anonuid=36,anongid=36)
```

```bash
systemctl restart rpcbind
systemctl restart nfs

exportfs -r

service ovirt-engine restart
```

### 5、上传iso镜像

```bash
engine-iso-uploader -i iso upload /root/cirros-0.3.4-x86_64-disk.iso
```

### 6、查看ovirt-engine日志

```bash
tailf /var/log/ovirt-engine/engine.log
```

### 7、ovirt node

> 安装完oVirt Engine服务后，就可以安装节点主机来运行虚拟机了。在oVirt架构中，你可以使用 oVirt Node, Fedora 或者 CentOS 做为节点主机的操作系统。

> centos7 node 修改hosts文件engine加进去

### 8、使用virsh list

```bash
virsh list
```

virsh 连接 qemu:///system 时使用 SASL 认证，用户名 vdsm@ovirt，密码为安装时生成的默认值（见 [oVirt 运维](ovirt_admin.md) 的 NAT 网络一节）。

```bash
hosted-engine --help
```

## 四、ovirt编译

### （一）、使用rpm方式编译

```bash
wget http://resources.ovirt.org/pub/ovirt-4.1/rpm/el7Workstation/SRPMS/ovirt-engine-4.1.4.2-1.el7.centos.src.rpm

# axel -n 4 http://resources.ovirt.org/pub/ovirt-4.1/rpm/el7Workstation/SRPMS/ovirt-engine-4.1.4.2-1.el7.centos.src.rpm

rpm -i ovirt-engine-4.1.4.2-1.el7.centos.src.rpm

vim ~/rpmbuild/SPECS/ovirt-engine.spec

rpm -ql ovirt-engine |grep jar

yum -y install rpm-build

# 根据 spec 文件同时构建二进制 RPM 和源代码 RPM
rpmbuild -ba ~/rpmbuild/SPECS/ovirt-engine.spec
```

> Building locales requires more than 10240 available file descriptors, currently 1024

```bash
ulimit -n 10240
```

> [ERROR] OutOfMemoryError: Increase heap size or lower gwt.jjs.maxThreads

```bash
cd /root/rpmbuild/SOURCES

tar -zxvf ovirt-engine-4.1.4.2.tar.gz

vim frontend/webadmin/modules/pom.xml
```

修改 pom.xml 中的 GWT 编译参数（-Xmx 为最大堆，-Xms 为初始堆）：

```xml
<gwt.jvmArgs>-Xms8g -Xmx8g -XX:MaxDirectMemorySize=4096m</gwt.jvmArgs>

<gwt-plugin.extraJvmArgs>
  -Dgwt.jjs.permutationWorkerFactory=com.google.gwt.dev.ThreadedPermutationWorkerFactory \
  -Dgwt.jjs.maxThreads=1 \
  -Djava.io.tmpdir="${project.build.directory}/tmp" \
  -Djava.util.prefs.systemRoot="${project.build.directory}/tmp" \
  -Djava.util.prefs.userRoot="${project.build.directory}/tmp" \
  -Djava.util.logging.config.class=org.ovirt.engine.ui.gwtextension.JavaLoggingConfig \
  ${gwt.jvmArgs}
</gwt-plugin.extraJvmArgs>
```

```bash
rm -rf ovirt-engine-4.1.4.2.tar.gz

tar -zcvf ovirt-engine-4.1.4.2.tar.gz *

# 重新编译
rpmbuild -ba ~/rpmbuild/SPECS/ovirt-engine.spec
```

### （二）、搭建环境并使用build方式编译

#### 一、安装构建环境

##### 1、安装snapshot库

```bash
yum -y install http://resources.ovirt.org/pub/yum-repo/ovirt-release42.rpm
```

##### 2、安装编译依赖包

```bash
yum -y install mailcap openssl m2crypto python-psycopg2 python-cheetah python-daemon libxml2-python unzip ovirt-host-deploy ovirt-setup-lib git maven postgresql-server java-1.8.0-openjdk-devel wget python-pip
```

##### 3、检查 JDK

使用“alternatives”命令验证javac是否已经指向已安装的Jdk1.8路径。

```bash
alternatives --display javac
```

如果javac没有指向正确的目录，那么可以使用以下命令进行设置。

```bash
alternatives --set javac /usr/lib/jvm/java-1.8.0-openjdk-1.8.0.141-1.b16.el7_3.x86_64/bin/javac
```

##### 4、检查 maven

验证Maven的环境变量已经设置成功

```bash
mvn -version
```

Maven 设置

设置 ~/.m2/ directory 库。

将下列内容拷贝到配置settings文件中。

```bash
cat > ~/.m2/settings.xml <<"EOT"

<settings xmlns="http://maven.apache.org/POM/4.0.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="http://maven.apache.org/POM/4.0.0
                         http://maven.apache.org/xsd/settings-1.0.0.xsd">
     <activeProfiles>
          <activeProfile>oVirtEnvSettings</activeProfile>
     </activeProfiles>
     <profiles>
          <profile>
               <id>oVirtEnvSettings</id>
               <properties>                               
                    <jbossHome>${env.JBOSS_HOME}</jbossHome>
                    <JAVA_HOME>${env.JAVA_HOME}</JAVA_HOME>
               </properties>
          </profile>
      </profiles>
</settings>

EOT
```

备注：

一定要配置以上maven配置文件，否则在后续编译中会出错。请确保jdk的环境变量设置正确。

在环境变量中设置以上需要的环境变量方法为:在用户的家目录中将以下环境变量添加到/etc/profile文件中。

```bash
export JAVA_HOME=/usr/lib/jvm/java-1.8.0-openjdk-1.8.0.151-1.b12.el7_4.x86_64/
export JBOSS_HOME=/usr/share/jboss-as
```

#### 二、安装JBoss AS

```bash
cd /usr/share
wget http://download.jboss.org/jbossas/7.1/jboss-as-7.1.1.Final/jboss-as-7.1.1.Final.tar.gz
tar -zxvf jboss-as-7.1.1.Final.tar.gz --no-same-owner
ln -s /usr/share/jboss-as-7.1.1.Final /usr/share/jboss-as
su - -c 'chmod -R 777 /usr/share/jboss-as'
```

校验是否安装成功

```bash
/usr/share/jboss-as/bin/standalone.sh
```

请确保对于$JBOSS_HOME/standalone/deployments文件夹有写权限，该目录是ovirt-engine的部署目录。

TroubleShooting

##### 1、下面是一些有用的JAVA_OPTS的设置，可以添加到standalone.conf脚本中：

- `-Xmx512m`：最大 Java 堆 512m
- `-Xdebug`：开启调试

##### 2、在运行时添加-b 0.0.0.0用于绑定所有的IP

##### 3、确定8080或者8009端口未被占用。其他可能需要的端口号有:8443/8083/1090/4457

##### 4、JBoss会绑定主机名称，确认该主机名称已经被添加到/etc/hosts文件中。

##### 5、如果部署后的文件并不是最新的代码，可以使用下面的语句移除已经先部署的代码。

```bash
cd $JBOSS_HOME/standalone

rm -rf deployments/engine.ear
rm -rf deployments/engine.ear.deployed
rm -rf tmp
# 仅在开发环境执行
rm -rf data

# 如更换了 JBOSS_HOME，同步修改环境变量、目录权限和 ~/.m2/settings.xml
su - -c 'chmod -R 777 /usr/share/jboss-as'
```

#### 三、安装PostgreSQL

初始化数据库

```bash
service postgresql initdb
chkconfig postgresql on
service postgresql restart
```


修改数据库连接

```bash
vim /var/lib/pgsql/data/pg_hba.conf
```

```text
默认：
# TYPE  DATABASE    USER        CIDR-ADDRESS          METHOD
# "local" is for Unix domain socket connections only
local   all         all                               peer
# IPv4 local connections:
host    all         all         127.0.0.1/32          ident
# IPv6 local connections:
host    all         all         ::1/128               ident

做如下修改：【ps:如果后期有问题，可将ident,password,password都修改为trust】
# TYPE  DATABASE    USER        CIDR-ADDRESS          METHOD
# "local" is for Unix domain socket connections only
local   all         all                               ident
# IPv4 local connections:
host    all         all         127.0.0.1/32          password
# IPv6 local connections:
host    all         all         ::1/128               password
```

重启：

```bash
service postgresql restart
```

创建数据库

```bash
su - postgres -c "psql -d template1 -c \"create user engine password 'engine';\""
```

```bash
# CREATE ROLE

su - postgres -c "psql -d template1 -c \"create database engine owner engine template template0 encoding 'UTF8' lc_collate 'en_US.UTF-8' lc_ctype 'en_US.UTF-8';\""

# CREATE DATABASE
```

#### 四、编译oVirt-engine源码（切换至普通用户模式）

1. **获取源码**

```bash
git clone https://gerrit.ovirt.org/ovirt-engine
```
编译（必须在ovirt-engine目录下）

```bash
make install-dev PREFIX="$HOME/ovirt-engine"
```

#### 五、Setup安装（切换至普通用户模式）

```bash
$HOME/ovirt-engine/bin/engine-setup
```

#### 六、启动服务（切换至普通用户模式）

```bash
$HOME/ovirt-engine/share/ovirt-engine/services/ovirt-engine/ovirt-engine.py start
```

#### 七、修改代码后

重新安装： 

```bash
make install-dev PREFIX="$HOME/ovirt-engine"
```

重新编译： 

```bash
make clean install-dev PREFIX="$HOME/ovirt-engine"
```

重新编译指定模块： 

```bash
make clean install-dev PREFIX=$HOME/ovirt-engine \
EXTRA_BUILD_FLAGS="-pl org.ovirt.engine.core:webadmin"
```


GWT调试模式：

```bash
make install-dev PREFIX="$HOME/ovirt-engine"
make gwt-debug DEBUG_MODULE=<module>
```

其中 <module> 为 webadmin 或 userportal-gwtp。

### （三）、编译开发

#### 添加ovirt42源

```bash
yum install http://resources.ovirt.org/pub/yum-repo/ovirt-release42.rpm
touch /etc/yum.repos.d/ovirt-snapshots.repo
```

```text
[ovirt-snapshots]
name=local
baseurl=http://resources.ovirt.org/pub/ovirt-master-snapshot/rpm/el$releasever
enabled=1
gpgcheck=0
priority=10

[ovirt-snapshots-static]
name=local
baseurl=http://resources.ovirt.org/pub/ovirt-master-snapshot-static/rpm/el$releasever
enabled=1
gpgcheck=0
priority=10
```

#### 安装第三方包

```bash
yum -y install git java-devel maven openssl postgresql-server \
     m2crypto python-psycopg2 python-cheetah python-daemon libxml2-python \
     unzip pyflakes python-pep8 python-docker-py mailcap python-jinja2 \
     python-dateutil bind-utils
```

#### WildFly 8.2 for oVirt 3.6+ development

```bash
yum -y install ovirt-engine-wildfly ovirt-engine-wildfly-overlay
```

#### JBoss 7.1.1 for backporting changes to oVirt 3.5

```bash
yum -y install ovirt-engine-jboss-as
```

#### 安装ovirt包

```bash
yum install ovirt-host-deploy ovirt-setup-lib ovirt-js-dependencies
```

#### Make sure openjdk is the java preferred:

```bash
alternatives --config java
alternatives --config javac
```

#### 数据库配置

```bash
# postgresql-setup -D /data/psql initdb
postgresql-setup initdb

vim /var/lib/pgsql/data/pg_hba.conf
```

```text
host    all             all             192.0.2.0/24            trust
```

```bash
systemctl restart postgresql.service
systemctl enable postgresql.service

su - postgres -c "psql -d template1 -c \"create user engine password 'engine';\""
su - postgres -c "psql -d template1 -c \"create database engine owner engine template template0 encoding 'UTF8' lc_collate 'en_US.UTF-8' lc_ctype 'en_US.UTF-8';\""
```

#### 编译

```bash
mkdir -p "$HOME"
cd "$HOME"
git clone https://gerrit.ovirt.org/ovirt-engine

cd ovirt-engine
make install-dev PREFIX="$HOME/ovirt-engine"
```

如果要用 WildFly 8.2，需要手动配置 ovirt-engine-wildfly-overlay：

```bash
echo 'ENGINE_JAVA_MODULEPATH="/usr/share/ovirt-engine-wildfly-overlay/modules:${ENGINE_JAVA_MODULEPATH}"' \
  > $PREFIX/etc/ovirt-engine/engine.conf.d/20-setup-jboss-overlay.conf
```

#### 运行

```bash
$HOME/ovirt-engine/bin/engine-setup
```

#### ovirt运行起来过后，开启ovirt-engine服务

```bash
$HOME/ovirt-engine/share/ovirt-engine/services/ovirt-engine/ovirt-engine.py start
```

## 五、定制化图标

### 1、ovirt_top_logo.png

```text
/usr/share/ovirt-engine/branding/ovirt.brand/images/ovirt_top_logo.png
```

### 2、/usr/share/ovirt-engine/branding/ovirt.brand/welcome_page.template

```html
<script>
    //document.location = "webadmin/?locale={userLocale}";
    document.location = "webadmin/?locale=zh_CN";
</script>
```

### 3、vim backend/manager/modules/welcome/src/main/webapp/WEB-INF/ovirt-engine.jsp

```text
<html class="obrand_background" style="display:none">

//document.write('<span class="version-text"><fmt:message key="obrand.welcome.version"><fmt:param value="${requestScope[\'version\']}" /> </fmt:message></span>')
```

### 4、common.css

```css
.obrand_loginPageLogoImage {
    /*background-image: url(images/ovirt_top_right_logo.png);*/
}
```

### 5、branding/ovirt.brand/external_resources.properties

将该文件中的条目全部注释掉。

### 6、vim messages_zh_CN.properties

把文案中的 oVirt 替换为 tmpCloud。

## 六、add license

>  本地开发环境打包，打包结果如enginesso.war文件夹，将目录下所有文件拷贝至服务器engine部署目录，例如/usr/share/ovirt-engine/engine.ear/enginesso.war/，然后重启服务即可 

```java
org.ovirt.engine.core.sso.servlets.InteractiveAuthServlet

/**
             * 注册码验证开始
             */
            boolean checkRes = true;
            try {
                String filepath = "/etc/ovirt-engine/license";
                File file = new File(filepath);
                if(!file.exists()){
                    response.sendRedirect(request.getContextPath() + "/fileNotException.html");
                    return;
                }
                BufferedReader reader = new BufferedReader(new InputStreamReader(new FileInputStream(filepath)));
                String firstLine = reader.readLine();

                String reg = firstLine.substring(0,36);
                String mac2 = firstLine.substring(36);

                String mac = getStr1(reg) + mac2;
                String regCode = getStr2(reg);

                if(!(regCode.contains("base") | regCode.contains("super"))){
                    log.error("error user");
                    response.sendRedirect(request.getContextPath() + "/roleException.html");
                    return;
                }else {
                    Long timeString = Long.valueOf(regCode.substring(0,10));
                    Long nowtime = System.currentTimeMillis()/1000;
                    if(nowtime>timeString){
                        log.error("error time");
                        response.sendRedirect(request.getContextPath() + "/timeException.html");
                        return;
                    }
                }
                if(regCode.contains("base")){
                    String machineCodePath = "/etc/ovirt-engine/product_uuid";
                    reader = new BufferedReader(new InputStreamReader(new FileInputStream(machineCodePath)));
                    String machineCode = reader.readLine().replace("/","");

                    String publicKey = RSAUtils.loadKeyByFile("/etc/ovirt-engine/license_public_key.pem");

                    checkRes = RSAUtils.verify(BaseEncoding.base64().decode(publicKey), machineCode.getBytes(), BaseEncoding.base64().decode(mac));
                    if (checkRes == false){
                        response.sendRedirect(request.getContextPath() + "/systemStand.html");
                        return;
                    }
                }
                reader.close();
            } catch (Exception e) {
                log.error(e.getMessage());
                log.error("-------------解析license信息发生异常--------------");
                response.sendRedirect(request.getContextPath() + "/fileException.html");
                return;
            }
```

## 七、运维

[Hosted Engine、身份集成、Cinder、备份与恢复](ovirt_admin.md)
