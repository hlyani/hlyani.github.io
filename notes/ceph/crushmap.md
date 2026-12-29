# Ceph CRUSH Map 与数据分布

修改 CRUSH 规则前单独保存原始二进制和反编译文本。先检查目标池使用哪条规则，再在离线副本上模拟数据分布。故障域设为 host 时，要有足够多的可选主机放置副本。

## 一、获取与使用 crushmap

### 1、获得 crush map，获得默认 crushmap (二进制)

```bash
ceph osd getcrushmap -o crushmap.dump
```

### 2、转换 crushmap 格式 (二进制 -> 文本格式)

```bash
crushtool -d crushmap.dump -o crushmap.txt
```

### 3、转换 crushmap 格式(文本 -> 二进制格式)

```bash
crushtool -c crushmap.txt -o crushmap.done
```

### 4、重新使用新 crushmap

```bash
ceph osd setcrushmap -i crushmap.done
```

## 二、crushmap

> 示例为旧版 straw 算法的导出结果，新集群默认 straw2。

```text
# begin crush map
tunable choose_local_tries 0
tunable choose_local_fallback_tries 0
tunable choose_total_tries 50
tunable chooseleaf_descend_once 1
tunable chooseleaf_vary_r 1
tunable straw_calc_version 1

# devices
device 0 osd.0
device 1 osd.1
device 2 osd.2
device 3 osd.3
device 4 osd.4
device 5 osd.5
device 6 osd.6
device 7 osd.7
device 8 osd.8
device 9 osd.9
device 10 osd.10
device 11 osd.11
device 12 osd.12
device 13 osd.13
device 14 osd.14

# types
type 0 osd
type 1 host
type 2 chassis
type 3 rack
type 4 row
type 5 pdu
type 6 pod
type 7 room
type 8 datacenter
type 9 region
type 10 root

# buckets
host ceph-node1-sata {
	id -3		# do not change unnecessarily
	# weight 4.000
	alg straw
	hash 0	# rjenkins1
	item osd.0 weight 1.000
	item osd.1 weight 1.000
	item osd.2 weight 1.000
	item osd.3 weight 1.000
}
host ceph-node2-sata {
	id -4		# do not change unnecessarily
	# weight 4.000
	alg straw
	hash 0	# rjenkins1
	item osd.4 weight 1.000
	item osd.5 weight 1.000
	item osd.6 weight 1.000
	item osd.7 weight 1.000
}
host ceph-node3-sata {
	id -5		# do not change unnecessarily
	# weight 4.000
	alg straw
	hash 0	# rjenkins1
	item osd.8 weight 1.000
	item osd.9 weight 1.000
	item osd.10 weight 1.000
	item osd.11 weight 1.000
}
root sata {
	id -1		# do not change unnecessarily
	# weight 12.000
	alg straw
	hash 0	# rjenkins1
	item ceph-node1-sata weight 4.000
	item ceph-node2-sata weight 4.000
	item ceph-node3-sata weight 4.000
}
host ceph-node1-ssd {
	id -6		# do not change unnecessarily
	# weight 1.000
	alg straw
	hash 0	# rjenkins1
	item osd.12 weight 1.000
}
host ceph-node2-ssd {
	id -7		# do not change unnecessarily
	# weight 1.000
	alg straw
	hash 0	# rjenkins1
	item osd.13 weight 1.000
}
host ceph-node3-ssd {
	id -8		# do not change unnecessarily
	# weight 1.000
	alg straw
	hash 0	# rjenkins1
	item osd.14 weight 1.000
}
root ssd {
	id -2		# do not change unnecessarily
	# weight 3.000
	alg straw
	hash 0	# rjenkins1
	item ceph-node1-ssd weight 1.000
	item ceph-node2-ssd weight 1.000
	item ceph-node3-ssd weight 1.000
}

# rules
rule sata {
	ruleset 0
	type replicated
	min_size 1
	max_size 10
	step take sata
	step chooseleaf firstn 0 type host
	step emit
}
rule ssd {
	ruleset 1
	type replicated
	min_size 1
	max_size 10
	step take ssd
	step chooseleaf firstn 0 type host
	step emit
}

# end crush map
```
