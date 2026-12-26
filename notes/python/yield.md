# Python 生成器与 yield

用斐波那契数列对比三种写法。这里的 `n` 是要取的项数，第一项为 1。下面三段可以放在同一个 Python 3 文件中顺序执行。

## 列表与迭代器

列表适合多次遍历和按下标查找。迭代器只保留当前位置，用 `next` 取下一项，到末尾时抛出 `StopIteration`。

```python
def fib_list(n):
    result = []
    a, b = 0, 1
    for _ in range(n):
        result.append(b)
        a, b = b, a + b
    return result


class Fab:
    def __init__(self, n):
        self.remaining = n
        self.a, self.b = 0, 1

    def __iter__(self):
        return self

    def __next__(self):
        if self.remaining <= 0:
            raise StopIteration
        self.remaining -= 1
        self.a, self.b = self.b, self.a + self.b
        return self.a
```

## 生成器在何处暂停

调用含 `yield` 的生成器函数会得到生成器对象。第一次取值才开始执行函数体，每次 `yield` 交出一个值，下一次取值时从暂停处继续，局部变量仍然保留。执行到 `return` 或函数末尾就结束迭代。

```python
def fab(n):
    a, b = 0, 1
    for _ in range(n):
        yield b
        a, b = b, a + b
```

## 为什么第二次遍历为空

```python
expected = [1, 1, 2, 3, 5]
assert fib_list(5) == list(Fab(5)) == list(fab(5)) == expected
it = fab(5)
assert next(it) == 1
assert list(it) == expected[1:]
assert list(it) == []
assert next(it, None) is None
assert list(fab(0)) == []
```

要从头开始就重新调用 `fab(5)`。要重复读取同一批结果，可以第一次就把它转成列表。旧版 Python 的 `it.next()` 在 Python 3 中写作 `next(it)`。

[Python 教程中的生成器](https://docs.python.org/zh-cn/3/tutorial/classes.html#generators)
