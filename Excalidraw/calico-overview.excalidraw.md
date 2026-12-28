---
excalidraw-plugin: parsed
tags: [excalidraw]
---
==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠== You can decompress Drawing data with the command palette: 'Decompress current Excalidraw file'. For more info check in plugin settings under 'Saving'

# Excalidraw Data

## Text Elements
Calico 组件与架构 ^8JRhDQiT88WCe3fD

Node 1（192.168.1.1） ^NJJOsTbEheWpMrpT

Workload
(Pod) ^nTvNUhkysUUHxRDi

Kernel
iptables
Routes ^VUTKmuQlHPZaggBn

Felix ^pC6N5rA4VukeWxud

BIRD
(BGP) ^3jN5PqR4JF6EB0WW

Node 2（192.168.1.10） ^EXnXAY8Qu8JiZXVK

Workload
(Pod) ^zYVQmNGz6LclE6MW

Kernel
iptables
Routes ^kPcNrAuXVcT5kWEh

Felix ^yiSN8mhQdi0Ckv2L

BIRD
(BGP) ^8cDVcGDXYCoIaT6i

etcd ^3Ce3r7grRE2GMs8H

BGP Route
Reflector (BIRD) ^siWkqE8VcvCk5Sr8

Felix：Calico Agent，运行在每个
节点，负责设置 IP、路由、
iptables/ACL，保证容器网络互通。

etcd：分布式存储，保存网络
元数据，保证一致性。

BGP Client（BIRD）：把 Felix 写入
内核的路由通过 BGP 广播到
Calico 网络。

Route Reflector：大规模部署时
分级分发路由，避免全互联 mesh。

calicoctl：命令行管理工具。 ^TzBkT3TzZLis9Gu5

纯三层方案：通过 BGP 路由，无隧道 / Overlay，性能好；支持容器、虚拟机、物理机。
基于 iptables 实现 Network Policy：多租户隔离、安全组、可达性限制。 ^aNqkCJ4mZrEZsKET

## Drawing
```json
{
 "type": "excalidraw",
 "version": 2,
 "source": "https://github.com/zsviczian/obsidian-excalidraw-plugin",
 "elements": [
  {
   "id": "8JRhDQiT88WCe3fD",
   "type": "text",
   "x": 40,
   "y": 20,
   "width": 184.0,
   "height": 25.0,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 335359271,
   "version": 1,
   "versionNonce": 1342176090,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 20,
   "fontFamily": 2,
   "text": "Calico 组件与架构",
   "textAlign": "left",
   "verticalAlign": "top",
   "containerId": null,
   "originalText": "Calico 组件与架构",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00000"
  },
  {
   "id": "M4HaC4Juv8skRLsW",
   "type": "rectangle",
   "x": 40,
   "y": 70,
   "width": 380,
   "height": 180,
   "angle": 0,
   "strokeColor": "#1971c2",
   "backgroundColor": "#d0ebff",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 3
   },
   "seed": 1118594781,
   "version": 1,
   "versionNonce": 263787272,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00001"
  },
  {
   "id": "NJJOsTbEheWpMrpT",
   "type": "text",
   "x": 55,
   "y": 80,
   "width": 170.80000000000007,
   "height": 17.5,
   "angle": 0,
   "strokeColor": "#1864ab",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 749960740,
   "version": 1,
   "versionNonce": 649122506,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 14,
   "fontFamily": 2,
   "text": "Node 1（192.168.1.1）",
   "textAlign": "left",
   "verticalAlign": "top",
   "containerId": null,
   "originalText": "Node 1（192.168.1.1）",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00002"
  },
  {
   "id": "OwkWolGc97KYZUzx",
   "type": "rectangle",
   "x": 60,
   "y": 120,
   "width": 120,
   "height": 60,
   "angle": 0,
   "strokeColor": "#1971c2",
   "backgroundColor": "#ffffff",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1890580204,
   "version": 1,
   "versionNonce": 718476144,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "nTvNUhkysUUHxRDi",
     "type": "text"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00003"
  },
  {
   "id": "nTvNUhkysUUHxRDi",
   "type": "text",
   "x": 88.80000000000001,
   "y": 133.75,
   "width": 62.39999999999999,
   "height": 32.5,
   "angle": 0,
   "strokeColor": "#1971c2",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1867169741,
   "version": 1,
   "versionNonce": 50951361,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 13,
   "fontFamily": 5,
   "text": "Workload\n(Pod)",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "OwkWolGc97KYZUzx",
   "originalText": "Workload\n(Pod)",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00004"
  },
  {
   "id": "rXxtG7gGv0LOqqXp",
   "type": "rectangle",
   "x": 200,
   "y": 120,
   "width": 120,
   "height": 100,
   "angle": 0,
   "strokeColor": "#868e96",
   "backgroundColor": "#e9ecef",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1679992639,
   "version": 1,
   "versionNonce": 1980446324,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "VUTKmuQlHPZaggBn",
     "type": "text"
    },
    {
     "id": "kcxlR3NwfNTilSKE",
     "type": "arrow"
    },
    {
     "id": "E7Y7bvuSznOG61HT",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00005"
  },
  {
   "id": "VUTKmuQlHPZaggBn",
   "type": "text",
   "x": 231.2,
   "y": 147.5,
   "width": 57.60000000000001,
   "height": 45.0,
   "angle": 0,
   "strokeColor": "#868e96",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1216751437,
   "version": 1,
   "versionNonce": 1081885553,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 12,
   "fontFamily": 5,
   "text": "Kernel\niptables\nRoutes",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "rXxtG7gGv0LOqqXp",
   "originalText": "Kernel\niptables\nRoutes",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00006"
  },
  {
   "id": "lbf6OZ6NRh1iO3J7",
   "type": "rectangle",
   "x": 330,
   "y": 110,
   "width": 80,
   "height": 44,
   "angle": 0,
   "strokeColor": "#2f9e44",
   "backgroundColor": "#b2f2bb",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 476076031,
   "version": 1,
   "versionNonce": 791403540,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "pC6N5rA4VukeWxud",
     "type": "text"
    },
    {
     "id": "kcxlR3NwfNTilSKE",
     "type": "arrow"
    },
    {
     "id": "octhqlIctvxHks5z",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00007"
  },
  {
   "id": "pC6N5rA4VukeWxud",
   "type": "text",
   "x": 350.5,
   "y": 123.875,
   "width": 39.0,
   "height": 16.25,
   "angle": 0,
   "strokeColor": "#2f9e44",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1136726893,
   "version": 1,
   "versionNonce": 764201332,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 13,
   "fontFamily": 5,
   "text": "Felix",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "lbf6OZ6NRh1iO3J7",
   "originalText": "Felix",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00008"
  },
  {
   "id": "BE5LlEiVnN4SgeJp",
   "type": "rectangle",
   "x": 330,
   "y": 170,
   "width": 80,
   "height": 54,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "#ffec99",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1915048862,
   "version": 1,
   "versionNonce": 80594153,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "3jN5PqR4JF6EB0WW",
     "type": "text"
    },
    {
     "id": "E7Y7bvuSznOG61HT",
     "type": "arrow"
    },
    {
     "id": "T3iIty0BfdNKn6rb",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00009"
  },
  {
   "id": "3jN5PqR4JF6EB0WW",
   "type": "text",
   "x": 352.0,
   "y": 182.0,
   "width": 36.0,
   "height": 30.0,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 970004817,
   "version": 1,
   "versionNonce": 14204999,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 12,
   "fontFamily": 5,
   "text": "BIRD\n(BGP)",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "BE5LlEiVnN4SgeJp",
   "originalText": "BIRD\n(BGP)",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00010"
  },
  {
   "id": "xQWhH9usd9Ow0v0V",
   "type": "line",
   "x": 180.0,
   "y": 158.57142857142858,
   "width": 20.0,
   "height": 2.857142857142833,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1245363003,
   "version": 1,
   "versionNonce": 872395779,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0.0,
     0.0
    ],
    [
     20.0,
     2.857142857142833
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": null,
   "endBinding": null,
   "startArrowhead": null,
   "endArrowhead": null,
   "index": "a00011"
  },
  {
   "id": "kcxlR3NwfNTilSKE",
   "type": "arrow",
   "x": 325.27404897265984,
   "y": 147.45078308217205,
   "width": 0.5480979453196824,
   "height": 0.18934292656498997,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 270551271,
   "version": 1,
   "versionNonce": 1321694066,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     -0.5480979453196824,
     0.18934292656498997
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "lbf6OZ6NRh1iO3J7",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "rXxtG7gGv0LOqqXp",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00012"
  },
  {
   "id": "E7Y7bvuSznOG61HT",
   "type": "arrow",
   "x": 324.8558614522581,
   "y": 185.919165992827,
   "width": 0.2882770954837497,
   "height": 0.07075892343689816,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 1000665787,
   "version": 1,
   "versionNonce": 309381430,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     0.2882770954837497,
     0.07075892343689816
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "rXxtG7gGv0LOqqXp",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "BE5LlEiVnN4SgeJp",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00013"
  },
  {
   "id": "ciOD4cRikdtXCkKY",
   "type": "rectangle",
   "x": 40,
   "y": 280,
   "width": 380,
   "height": 180,
   "angle": 0,
   "strokeColor": "#1971c2",
   "backgroundColor": "#d0ebff",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 3
   },
   "seed": 456689026,
   "version": 1,
   "versionNonce": 490398002,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00014"
  },
  {
   "id": "EXnXAY8Qu8JiZXVK",
   "type": "text",
   "x": 55,
   "y": 290,
   "width": 179.20000000000007,
   "height": 17.5,
   "angle": 0,
   "strokeColor": "#1864ab",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1440977558,
   "version": 1,
   "versionNonce": 271535965,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 14,
   "fontFamily": 2,
   "text": "Node 2（192.168.1.10）",
   "textAlign": "left",
   "verticalAlign": "top",
   "containerId": null,
   "originalText": "Node 2（192.168.1.10）",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00015"
  },
  {
   "id": "hizRIB5cg0LWaEal",
   "type": "rectangle",
   "x": 60,
   "y": 330,
   "width": 120,
   "height": 60,
   "angle": 0,
   "strokeColor": "#1971c2",
   "backgroundColor": "#ffffff",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 382858699,
   "version": 1,
   "versionNonce": 1218617715,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "zYVQmNGz6LclE6MW",
     "type": "text"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00016"
  },
  {
   "id": "zYVQmNGz6LclE6MW",
   "type": "text",
   "x": 88.80000000000001,
   "y": 343.75,
   "width": 62.39999999999999,
   "height": 32.5,
   "angle": 0,
   "strokeColor": "#1971c2",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1494019688,
   "version": 1,
   "versionNonce": 1798671638,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 13,
   "fontFamily": 5,
   "text": "Workload\n(Pod)",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "hizRIB5cg0LWaEal",
   "originalText": "Workload\n(Pod)",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00017"
  },
  {
   "id": "aohGfwVHnVOrmXQ8",
   "type": "rectangle",
   "x": 200,
   "y": 330,
   "width": 120,
   "height": 100,
   "angle": 0,
   "strokeColor": "#868e96",
   "backgroundColor": "#e9ecef",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 2037587625,
   "version": 1,
   "versionNonce": 2136809971,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "kPcNrAuXVcT5kWEh",
     "type": "text"
    },
    {
     "id": "3ucAq6HXWf2Td6P3",
     "type": "arrow"
    },
    {
     "id": "wMwkIeRm8ohD6J7n",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00018"
  },
  {
   "id": "kPcNrAuXVcT5kWEh",
   "type": "text",
   "x": 231.2,
   "y": 357.5,
   "width": 57.60000000000001,
   "height": 45.0,
   "angle": 0,
   "strokeColor": "#868e96",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1010605065,
   "version": 1,
   "versionNonce": 1910491181,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 12,
   "fontFamily": 5,
   "text": "Kernel\niptables\nRoutes",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "aohGfwVHnVOrmXQ8",
   "originalText": "Kernel\niptables\nRoutes",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00019"
  },
  {
   "id": "KumPuWugT1xnDE3i",
   "type": "rectangle",
   "x": 330,
   "y": 320,
   "width": 80,
   "height": 44,
   "angle": 0,
   "strokeColor": "#2f9e44",
   "backgroundColor": "#b2f2bb",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1954170922,
   "version": 1,
   "versionNonce": 764765166,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "yiSN8mhQdi0Ckv2L",
     "type": "text"
    },
    {
     "id": "3ucAq6HXWf2Td6P3",
     "type": "arrow"
    },
    {
     "id": "65j8HFOs38U9PXT5",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00020"
  },
  {
   "id": "yiSN8mhQdi0Ckv2L",
   "type": "text",
   "x": 350.5,
   "y": 333.875,
   "width": 39.0,
   "height": 16.25,
   "angle": 0,
   "strokeColor": "#2f9e44",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 729867339,
   "version": 1,
   "versionNonce": 986563861,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 13,
   "fontFamily": 5,
   "text": "Felix",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "KumPuWugT1xnDE3i",
   "originalText": "Felix",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00021"
  },
  {
   "id": "f1E9KZrTTpuJ3KjJ",
   "type": "rectangle",
   "x": 330,
   "y": 380,
   "width": 80,
   "height": 54,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "#ffec99",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 21808034,
   "version": 1,
   "versionNonce": 1794316442,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "8cDVcGDXYCoIaT6i",
     "type": "text"
    },
    {
     "id": "wMwkIeRm8ohD6J7n",
     "type": "arrow"
    },
    {
     "id": "8yELFdPySAxavtBI",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00022"
  },
  {
   "id": "8cDVcGDXYCoIaT6i",
   "type": "text",
   "x": 352.0,
   "y": 392.0,
   "width": 36.0,
   "height": 30.0,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1270410211,
   "version": 1,
   "versionNonce": 1026765157,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 12,
   "fontFamily": 5,
   "text": "BIRD\n(BGP)",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "f1E9KZrTTpuJ3KjJ",
   "originalText": "BIRD\n(BGP)",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00023"
  },
  {
   "id": "OfDsR1UbCV2zWwCN",
   "type": "line",
   "x": 180.0,
   "y": 368.57142857142856,
   "width": 20.0,
   "height": 2.8571428571428896,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 303648149,
   "version": 1,
   "versionNonce": 1653043871,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0.0,
     0.0
    ],
    [
     20.0,
     2.8571428571428896
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": null,
   "endBinding": null,
   "startArrowhead": null,
   "endArrowhead": null,
   "index": "a00024"
  },
  {
   "id": "3ucAq6HXWf2Td6P3",
   "type": "arrow",
   "x": 325.27404897265984,
   "y": 357.45078308217205,
   "width": 0.5480979453196824,
   "height": 0.18934292656496154,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 476597681,
   "version": 1,
   "versionNonce": 1644779177,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     -0.5480979453196824,
     0.18934292656496154
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "KumPuWugT1xnDE3i",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "aohGfwVHnVOrmXQ8",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00025"
  },
  {
   "id": "wMwkIeRm8ohD6J7n",
   "type": "arrow",
   "x": 324.8558614522581,
   "y": 395.919165992827,
   "width": 0.2882770954837497,
   "height": 0.07075892343692658,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 968245519,
   "version": 1,
   "versionNonce": 1376381612,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     0.2882770954837497,
     0.07075892343692658
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "aohGfwVHnVOrmXQ8",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "f1E9KZrTTpuJ3KjJ",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00026"
  },
  {
   "id": "vqQrdvEGhSQHsMX6",
   "type": "rectangle",
   "x": 520,
   "y": 90,
   "width": 150,
   "height": 64,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "#ffec99",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 3
   },
   "seed": 281868384,
   "version": 1,
   "versionNonce": 808972472,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "3Ce3r7grRE2GMs8H",
     "type": "text"
    },
    {
     "id": "octhqlIctvxHks5z",
     "type": "arrow"
    },
    {
     "id": "65j8HFOs38U9PXT5",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00027"
  },
  {
   "id": "3Ce3r7grRE2GMs8H",
   "type": "text",
   "x": 575.8,
   "y": 112.0,
   "width": 38.4,
   "height": 20.0,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 567053224,
   "version": 1,
   "versionNonce": 2035406124,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 16,
   "fontFamily": 5,
   "text": "etcd",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "vqQrdvEGhSQHsMX6",
   "originalText": "etcd",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00028"
  },
  {
   "id": "vBNsd2o6NzvOuKR0",
   "type": "rectangle",
   "x": 520,
   "y": 300,
   "width": 180,
   "height": 64,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "#ffec99",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 3
   },
   "seed": 1912361271,
   "version": 1,
   "versionNonce": 1967125475,
   "isDeleted": false,
   "boundElements": [
    {
     "id": "siWkqE8VcvCk5Sr8",
     "type": "text"
    },
    {
     "id": "T3iIty0BfdNKn6rb",
     "type": "arrow"
    },
    {
     "id": "8yELFdPySAxavtBI",
     "type": "arrow"
    }
   ],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "index": "a00029"
  },
  {
   "id": "siWkqE8VcvCk5Sr8",
   "type": "text",
   "x": 547.6,
   "y": 315.75,
   "width": 124.79999999999997,
   "height": 32.5,
   "angle": 0,
   "strokeColor": "#f08c00",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 659212200,
   "version": 1,
   "versionNonce": 692583719,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 13,
   "fontFamily": 5,
   "text": "BGP Route\nReflector (BIRD)",
   "textAlign": "center",
   "verticalAlign": "middle",
   "containerId": "vBNsd2o6NzvOuKR0",
   "originalText": "BGP Route\nReflector (BIRD)",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00030"
  },
  {
   "id": "octhqlIctvxHks5z",
   "type": "arrow",
   "x": 414.99506903233106,
   "y": 130.00021915411864,
   "width": 100.00986193533794,
   "height": 4.444882752681707,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 2144979312,
   "version": 1,
   "versionNonce": 624419031,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     100.00986193533794,
     -4.444882752681707
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "lbf6OZ6NRh1iO3J7",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "vqQrdvEGhSQHsMX6",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00031"
  },
  {
   "id": "65j8HFOs38U9PXT5",
   "type": "arrow",
   "x": 396.07503334506526,
   "y": 316.5044118403806,
   "width": 162.62266058259667,
   "height": 159.00882368076122,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 1454638552,
   "version": 1,
   "versionNonce": 482391909,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     162.62266058259667,
     -159.00882368076122
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "KumPuWugT1xnDE3i",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "vqQrdvEGhSQHsMX6",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00032"
  },
  {
   "id": "T3iIty0BfdNKn6rb",
   "type": "arrow",
   "x": 414.3578776856227,
   "y": 221.9513061981628,
   "width": 134.39535573986564,
   "height": 75.5973876036744,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 1913227900,
   "version": 1,
   "versionNonce": 375281078,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     134.39535573986564,
     75.5973876036744
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "BE5LlEiVnN4SgeJp",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "vBNsd2o6NzvOuKR0",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00033"
  },
  {
   "id": "8yELFdPySAxavtBI",
   "type": "arrow",
   "x": 414.77239989017517,
   "y": 393.0086250343203,
   "width": 100.45520021964967,
   "height": 31.39225006864058,
   "angle": 0,
   "strokeColor": "#1e1e1e",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": {
    "type": 2
   },
   "seed": 926403641,
   "version": 1,
   "versionNonce": 1907911905,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "points": [
    [
     0,
     0
    ],
    [
     100.45520021964967,
     -31.39225006864058
    ]
   ],
   "lastCommittedPoint": null,
   "startBinding": {
    "elementId": "f1E9KZrTTpuJ3KjJ",
    "focus": 0,
    "gap": 5
   },
   "endBinding": {
    "elementId": "vBNsd2o6NzvOuKR0",
    "focus": 0,
    "gap": 5
   },
   "startArrowhead": null,
   "endArrowhead": "arrow",
   "elbowed": false,
   "index": "a00034"
  },
  {
   "id": "TzBkT3TzZLis9Gu5",
   "type": "text",
   "x": 740,
   "y": 80,
   "width": 241.80000000000007,
   "height": 243.75,
   "angle": 0,
   "strokeColor": "#343a40",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 1613930215,
   "version": 1,
   "versionNonce": 379882491,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 13,
   "fontFamily": 2,
   "text": "Felix：Calico Agent，运行在每个\n节点，负责设置 IP、路由、\niptables/ACL，保证容器网络互通。\n\netcd：分布式存储，保存网络\n元数据，保证一致性。\n\nBGP Client（BIRD）：把 Felix 写入\n内核的路由通过 BGP 广播到\nCalico 网络。\n\nRoute Reflector：大规模部署时\n分级分发路由，避免全互联 mesh。\n\ncalicoctl：命令行管理工具。",
   "textAlign": "left",
   "verticalAlign": "top",
   "containerId": null,
   "originalText": "Felix：Calico Agent，运行在每个\n节点，负责设置 IP、路由、\niptables/ACL，保证容器网络互通。\n\netcd：分布式存储，保存网络\n元数据，保证一致性。\n\nBGP Client（BIRD）：把 Felix 写入\n内核的路由通过 BGP 广播到\nCalico 网络。\n\nRoute Reflector：大规模部署时\n分级分发路由，避免全互联 mesh。\n\ncalicoctl：命令行管理工具。",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00035"
  },
  {
   "id": "aNqkCJ4mZrEZsKET",
   "type": "text",
   "x": 40,
   "y": 500,
   "width": 573.9999999999999,
   "height": 35.0,
   "angle": 0,
   "strokeColor": "#343a40",
   "backgroundColor": "transparent",
   "fillStyle": "solid",
   "strokeWidth": 2,
   "strokeStyle": "solid",
   "roughness": 1,
   "opacity": 100,
   "groupIds": [],
   "frameId": null,
   "roundness": null,
   "seed": 964307024,
   "version": 1,
   "versionNonce": 115276969,
   "isDeleted": false,
   "boundElements": [],
   "updated": 1798443511431,
   "link": null,
   "locked": false,
   "fontSize": 14,
   "fontFamily": 2,
   "text": "纯三层方案：通过 BGP 路由，无隧道 / Overlay，性能好；支持容器、虚拟机、物理机。\n基于 iptables 实现 Network Policy：多租户隔离、安全组、可达性限制。",
   "textAlign": "left",
   "verticalAlign": "top",
   "containerId": null,
   "originalText": "纯三层方案：通过 BGP 路由，无隧道 / Overlay，性能好；支持容器、虚拟机、物理机。\n基于 iptables 实现 Network Policy：多租户隔离、安全组、可达性限制。",
   "autoResize": true,
   "lineHeight": 1.25,
   "index": "a00036"
  }
 ],
 "appState": {
  "gridSize": null,
  "viewBackgroundColor": "#ffffff"
 },
 "files": {}
}
```
%%
