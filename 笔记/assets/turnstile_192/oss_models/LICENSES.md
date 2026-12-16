# 第三方开源 3D 模型来源与许可声明

本目录下所有网格均为**免登录、公开开源、明确许可**的机器人/硬件 CAD 资产，用于在 Blender 5.2 中替换概念方盒、提升单门闸机模型精度：

| 本地文件 | 对应闸机编号 | 来源仓库 | 开源许可 | 说明 |
|---|---|---|---|---|
| `rplidar_husarion_mit.stl` | `#42` 2D LiDAR 激光雷达 | `husarion/rosbot_description` (`src/rosbot_description/meshes/rplidar.stl`) | **MIT** | RPLIDAR 二维激光雷达真实 CAD 外壳网格（96.5 KB） |
| `astra_3d_husarion_mit.stl` | `#45` 人数统计传感器（感测头） | `husarion/rosbot_description` (`src/rosbot_description/meshes/astra.stl`) | **MIT** | 3D 深度视觉感测头网格（151.9 KB） |
| `bldc_stator_be4108_mit.stl` | `#17` 直流电机（内部定子） | `aotenjo-xyz/BE4108` (`stator/BE4108-stator.stl`) | **MIT** | BE4108 无刷电机多槽定子铁芯网格（134.8 KB） |
| `ouster_os01_apache2.dae` | `#43` 3D LiDAR 激光雷达 | `husarion/husarion_components_description` (`meshes/ouster_os01.dae`) | **Apache-2.0** | Ouster OS0/OS1 多线三维激光雷达网格（310.1 KB） |
| `switch_teltonika_apache2.stl` | `#88` 网络交换机 | `husarion/husarion_components_description` (`meshes/teltonika_003R-00253_collision.stl`) | **Apache-2.0** | 工业导轨网络设备外壳网格（50.0 KB） |

其余部件（如按用户实拍 `JX100_MB V3.25DX` 精雕的 `#5 TD 门控板`、明纬风格 `#95 AC/DC 电源`、7 叶 `#178 散热风扇`、蘑菇头 `#113 急停按钮`、RK3566 风格 `#1 Linux 主控板` 及平滑弯曲 `#150–#165` 线束等）均为本项目 `build_turnstile_192.py` 原创程序化生成。
