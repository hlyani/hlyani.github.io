# Scala 集合处理

在 Scala REPL 中，把一组请求按状态码分类。先用小样本确认分类规则，再用于 [Spark](spark.md) 作业。

```scala
val codes = List(200, 201, 404, 503, 200)
val classes = codes.groupBy(_ / 100).map { case (k, xs) => (k, xs.size) }
val errors = codes.filter(_ >= 400)
assert(classes == Map(2 -> 3, 4 -> 1, 5 -> 1))
assert(errors == List(404, 503))
```

`groupBy` 按键分组，`map` 生成各组的数量，`filter` 保留满足条件的元素。试着把输入改为 `List.empty[Int]`，检查空数据时有没有用不安全的 `head`。

[Scala 集合方法](https://docs.scala-lang.org/scala3/book/collections-methods.html)
