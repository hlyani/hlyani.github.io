# Darknet 转 Caffe 与 Ascend OM 模型转换

## 一、Darknet to Caffe（X86_64）

> caffe 不支持 shortcut、route、upsample、yolo等这些yolov3的层
>
> shortcut 可以用 eltwise 替换
>
> route 可以用 concat 替换
>
> upsample 可以添加一层代码，重新编译caffe
>
> yolo 只能自己写

### 1、拉取caffe镜像

[Dockerfile](https://hub.docker.com/r/bvlc/caffe/dockerfile)

[git](https://github.com/hlyani/caffe)

```bash
docker pull bvlc/caffe:cpu
```

### 2、进入容器

[hlyani/darknet2caffe](https://github.com/hlyani/darknet2caffe)

```bash
git clone https://github.com/hlyani/darknet2caffe
```

```bash
docker run -it -v /root/yolov3:/srv/ -w /srv --name yolov3 bvlc/caffe:cpu bash
```

```bash
apt update && apt install vim

pip install torch future -i https://pypi.tuna.tsinghua.edu.cn/simple
```

### 3、修改caffe环境

```text
cp upsample_layer.hpp /opt/caffe/include/caffe/layers/
cp upsample_layer.cpp upsample_layer.cu /opt/caffe/src/caffe/layers/

vim /opt/caffe/src/caffe/proto/caffe.proto
...
//  optional WindowDataParameter window_data_param = 129;
  ...
  optional UpsampleParameter upsample_param = 149;
//}
...

...
//message PReLUParameter {
...
//}
...
message UpsampleParameter{
  optional int32 scale = 1 [default = 1];
}
```

### 4、重新编译 caffe

[参考Dockerfile](https://github.com/hlyani/caffe/blob/master/docker/gpu/Dockerfile)

`bvlc/caffe:cpu` 是 CPU 镜像，不含 CUDA/cuDNN；`-DUSE_CUDNN=1` 只适用于 GPU 环境（如上面的 GPU Dockerfile）。在 CPU 镜像内编译应改用：

```bash
cd /opt/caffe/build
cmake -DCPU_ONLY=1 ..
make -j"$(nproc)"
```

GPU 环境下的原记录：

```bash
cd /opt/caffe/build
cmake -DUSE_CUDNN=1 -DUSE_NCCL=0 ..
make -j"$(nproc)"
```

### 5、转换

[darknet2caffe](https://github.com/ChenYingpeng/darknet2caffe)

```bash
python darknet2caffe.py voc.cfg yolov3_tiny.weights yolov3-tiny.prototxt yolov3-tiny.caffemodel
```

### 6、转换边界与结果核对

原记录未完成 YOLO 检测层转换。先固定一张输入图和预处理参数，对比转换前后相同中间层的形状与数值。若检测头未导出，需另外实现解码和非极大值抑制，不能仅凭模型文件生成就判定转换成功。

## 二、.caffemodel to .om

### 1、安装环境

```text
参考：Atlas 300 编译、部署、使用手册-20210826.docx
```

原手册存放在旧示例仓库，公开访问已不可用。相关操作可参考 [Atlas 驱动构建](../other/build_atlas.md)。

[https://github.com/hlyani/detection](https://github.com/hlyani/detection)

### 2、转换

> 使用上面转换的.caffemodel

```bash
atc --model=yolov3-tiny.prototxt --weight=yolov3-tiny.caffemodel --framework=0 --output=yolov3-tiny.om --soc_version=Ascend310
```

### 3、运行 sample

旧示例地址为 `git@github.com:hlyani/darknet2caffe_sample.git`，需要确认仓库权限。

```bash
git clone git@github.com:hlyani/darknet2caffe_sample.git
```

> 拷贝转换的模型，再执行

```bash
python yolov3_read_avi.py
```
