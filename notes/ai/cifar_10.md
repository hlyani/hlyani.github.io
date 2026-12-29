# CIFAR-10 数据集与加载示例

CIFAR-10 共 60,000 张 32 × 32 的 RGB 图像，分为 10 类，每类 6,000 张。训练集有 50,000 张，分成 5 批。测试集有 10,000 张，每类 1,000 张。加载后先看训练集和测试集的第一维，再核对图像通道顺序。

[CIFAR-10简介](https://www.cnblogs.com/Jerry-Dong/p/8109938.html)



[CIFAR-10官网](https://www.cs.toronto.edu/~kriz/cifar.html)



[keras离线下载cifar数据集](https://blog.csdn.net/nima1994/article/details/79910597)

## 1、下载cifar-10
```bash
wget https://www.cs.toronto.edu/~kriz/cifar-10-python.tar.gz
```

通过源码 `keras/utils/data_utils.py` 可以看到下载后的文件保存至 `~/.keras/datasets/"fname".tar.gz`。

可以借助第三方工具下载数据集，然后（对于 Windows）移动到 `C:\Users\<用户名>\.keras\datasets` 目录下，并改名（包括后缀名）为 `cifar-10-batches-py.tar.gz`。

## 2、相关代码
```python
from keras.datasets import cifar10

(x_train, y_train), (x_test, y_test) = cifar10.load_data()

print(x_train[:4])
print(y_train[:4])
print(x_test[:4])
print(y_test[:4])

#coding:utf-8
import pickle
import numpy as np
import os

CIFAR_DIR = "/root/.keras/datasets/cifar-10-batches-py"
#print(os.listdir(CIFAR_DIR))

with open(os.path.join(CIFAR_DIR,"data_batch_1"),'rb') as f:
    data = pickle.load(f,encoding='latin1')
#    print(type(data))
#    print(dir(data))
#    print(data.keys())
#    print(type(data['data']))
#    print(type(data['batch_label']))
#    print(type(data['labels']))
#    print(type(data['filenames']))
# 32 * 32 = 1024，1024 * 3 = 3072
#    print(data['data'].shape)
#    print(data['data'][0:2])
#    print(data['labels'][0:2])
#    print(data['batch_label'])
#    print(data['filenames'][0:2])


image_arr = data['data'][1]
image_arr = image_arr.reshape((3,32,32))
image_arr = image_arr.transpose((1,2,0))

# 使数据可视化
import matplotlib.pyplot as plt
from matplotlib.pyplot import imshow

plt.imshow(image_arr)
plt.legend()
plt.show()
```
